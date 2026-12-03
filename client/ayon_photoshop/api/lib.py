import os
import sys
import contextlib
import traceback
import functools
import pyblish

from qtpy import QtCore

from ayon_core.lib import (
    env_value_to_bool,
    Logger,
    is_in_tests,
    BoolDef,
    UILabelDef
)
from ayon_core.addon import AddonsManager
from ayon_core.pipeline import install_host, registered_host
from ayon_core.pipeline.create import CreateContext

from ayon_core.tools.utils import host_tools
from ayon_core.tools.utils import get_ayon_qt_app
from ayon_core.tools.attribute_defs.dialog import (
    AttributeDefinitionsDialog,
)
# TODO: Import directly once 'package.py' requires an ayon-core version
#   with task in-use notification (ynput/ayon-core#2160). Until then the
#   addon also works with older ayon-core versions.
try:
    from ayon_core.pipeline.workfile.task_usage import (
        install_task_usage_tracker,
    )
    from ayon_core.tools.task_in_use import install_task_in_use_notifier
    HAS_TASK_IN_USE = True
except ImportError:
    HAS_TASK_IN_USE = False

from .launch_logic import ProcessLauncher, stub

log = Logger.get_logger(__name__)

# PSD stores documents with a side of up to 30000 px and a file size of up to
# 2 GB. Anything above either limit has to be saved as PSB. Only the dimension
# limit can be checked up front; the 2 GB limit depends on the compressed file
# size and is only detected when Photoshop refuses the PSD save.
PSD_MAX_DIMENSION = 30000


def document_requires_psb(doc_size=None):
    """Whether the document dimensions require the PSB format.

    PSD stores documents with a side of up to 'PSD_MAX_DIMENSION' pixels, so
    anything above that limit can only be PSB. Photoshop refuses such a save
    instead of converting the document itself.

    Args:
        doc_size (Optional[dict]): Document size payload with 'width' and
            'height' in pixels. When not provided, the size of the active
            document is queried.

    Returns:
        bool: Whether the document must be saved as PSB.

    """
    if doc_size is None:
        try:
            doc_size = stub().get_document_size()
        except Exception:
            log.debug("Could not read the document size", exc_info=True)
            return False

    if not doc_size:
        return False

    width = doc_size.get("width") or 0
    height = doc_size.get("height") or 0
    return width > PSD_MAX_DIMENSION or height > PSD_MAX_DIMENSION


def safe_excepthook(*args):
    traceback.print_exception(*args)


def main(*subprocess_args):
    from ayon_photoshop.api import PhotoshopHost

    host = PhotoshopHost()
    install_host(host)

    sys.excepthook = safe_excepthook

    # coloring in StdOutBroker
    os.environ["AYON_LOG_NO_COLORS"] = "0"
    app = get_ayon_qt_app()
    app.setQuitOnLastWindowClosed(False)

    launcher = ProcessLauncher(subprocess_args)
    launcher.start()

    env_workfiles_on_launch = os.getenv(
        "AYON_PHOTOSHOP_WORKFILES_ON_LAUNCH",
        # Backwards compatibility
        os.getenv("AVALON_PHOTOSHOP_WORKFILES_ON_LAUNCH", True)
    )
    workfiles_on_launch = env_value_to_bool(value=env_workfiles_on_launch)

    if is_in_tests():
        manager = AddonsManager()
        photoshop_addon = manager["photoshop"]

        launcher.execute_in_main_thread(
            functools.partial(
                photoshop_addon.publish_in_test,
                log,
                "ClosePS",
            )
        )
    elif env_value_to_bool("HEADLESS_PUBLISH"):
        manager = AddonsManager()
        webpublisher_addon = manager["webpublisher"]
        launcher.execute_in_main_thread(
            webpublisher_addon.headless_publish,
            log,
            "ClosePS",
            is_in_tests()
        )
    else:
        if HAS_TASK_IN_USE:
            install_task_in_use_notifier()
            # Context and workfile are read once Photoshop is connected
            launcher.execute_in_main_thread(
                install_task_usage_tracker, host
            )
        if workfiles_on_launch:
            launcher.execute_in_main_thread(
                host_tools.show_workfiles,
                save=env_value_to_bool("WORKFILES_SAVE_AS")
            )

    sys.exit(app.exec_())


@contextlib.contextmanager
def maintained_selection():
    """Maintain selection during context."""
    selection = stub().get_selected_layers()
    try:
        yield selection
    finally:
        stub().select_layers(selection)


def _get_layers_by_parent(all_layers):
    """Group layers by their immediate parent ID."""
    by_parent = {None: []}
    for layer in all_layers:
        parent_id = layer.parents[-1] if layer.parents else None
        if parent_id not in by_parent:
            by_parent[parent_id] = []
        by_parent[parent_id].append(layer)
    return by_parent


@contextlib.contextmanager
def isolated_layers_visibility(stub, layer_ids, all_layers=None):
    """Show only the specified layers and their ancestor paths, hiding all siblings.
    
    Similar to isolated_instance_visibility but supports multiple layer IDs.
    All specified layers and their ancestors will be visible simultaneously.
    
    Args:
        stub: PhotoshopServerStub
        layer_ids: List of layer IDs to show (can be single layer or multiple)
        all_layers: Optional list of PSItem layers (fetched if not provided)
    
    Tracks original visibility and restores it on exit.
    """
    if all_layers is None:
        all_layers = stub.get_layers()
    
    # Normalize to list if single ID provided
    if not isinstance(layer_ids, (list, tuple, set)):
        layer_ids = [layer_ids]
    
    layers_by_id = {layer.id: layer for layer in all_layers}
    layers_by_parent = _get_layers_by_parent(all_layers)
    
    # Build paths from all target layers to top-level
    path_ids = set()
    for layer_id in layer_ids:
        current = layers_by_id.get(layer_id)
        if not current:
            continue  # Skip if layer not found
        while current:
            path_ids.add(current.id)
            current = layers_by_id.get(current.parents[-1]) if current.parents else None

    if not path_ids:
        yield  # No-op if no valid layers found
        return

    # Record original visibility and build change map
    original_visibility = {}
    visibility_changes = {}
    
    for layer_id in path_ids:
        layer = layers_by_id.get(layer_id)
        if not layer:
            continue
        parent_id = layer.parents[-1] if layer.parents else None
        for sibling in layers_by_parent.get(parent_id, []):
            # Record original state before any changes
            if sibling.id not in original_visibility:
                original_visibility[sibling.id] = sibling.visible
            # Path layers visible, siblings hidden
            visibility_changes[sibling.id] = sibling.id in path_ids

    try:
        if visibility_changes:
            stub.set_layers_visibility(visibility_changes)
        yield
    finally:
        # Restore original visibility state
        if original_visibility:
            stub.set_layers_visibility(original_visibility)


def find_close_plugin(close_plugin_name, log):
    if close_plugin_name:
        plugins = pyblish.api.discover()
        for plugin in plugins:
            if plugin.__name__ == close_plugin_name:
                return plugin

    log.debug("Close plugin not found, app might not close.")


def publish_in_test(log, close_plugin_name=None):
    """Loops through all plugins, logs to console. Used for tests.
    Args:
        log (Logger)
        close_plugin_name (Optional[str]): Name of plugin with responsibility
            to close application.
    """

    # Error exit as soon as any error occurs.
    error_format = "Failed {plugin.__name__}: {error} -- {error.traceback}"
    close_plugin = find_close_plugin(close_plugin_name, log)

    for result in pyblish.util.publish_iter():
        for record in result["records"]:
            # Why do we log again? pyblish logger is logging to stdout...
            log.info("{}: {}".format(result["plugin"].label, record.msg))

        if not result["error"]:
            continue

        # QUESTION We don't break on error?
        error_message = error_format.format(**result)
        log.error(error_message)
        if close_plugin:  # close host app explicitly after error
            context = pyblish.api.Context()
            try:
                close_plugin().process(context)
            except Exception as exp:
                print(exp)


def update_content_on_context_change():
    """Update all creator instances to the current folder and task.

    Used when the workfile is saved into a different folder or task, so the
    publish instances created in the previous context are moved to the
    context the workfile is saved into.
    """
    host = registered_host()
    context = host.get_current_context()

    folder_path = context["folder_path"]
    task_name = context["task_name"]

    # Initializing the create context collects the existing instances from
    # the document and runs the auto creators, which update their own
    # instances to the context that is now stored in the document. Publish
    # plugins are not needed here.
    create_context = CreateContext(host, discover_publish_plugins=False)

    for instance in create_context.instances:
        instance_folder_path = instance.get("folderPath")
        if instance_folder_path and instance_folder_path != folder_path:
            instance["folderPath"] = folder_path

        instance_task = instance.get("task")
        if instance_task and instance_task != task_name:
            instance["task"] = task_name

    # Auto creators only change the instances in memory, so always save the
    # changes to the document.
    create_context.save_changes()


def prompt_reset_context():
    """Prompt the user to update the instances to the new context.

    This prompt is used on saving a workfile into a different folder or task
    to allow the existing publish instances to be moved to the new context.
    """
    # There is no artist to answer the prompt in headless or test runs.
    if is_in_tests() or env_value_to_bool("HEADLESS_PUBLISH"):
        log.debug("Skipping context update prompt in headless mode.")
        return None

    definitions = [
        UILabelDef(
            label=(
                "You are saving your workfile into a different folder or "
                "task."
                "\n\n"
                "Would you like to update the publish instances to the new "
                "context?\n"
            )
        ),
        BoolDef(
            "instances",
            label="Publish instances",
            tooltip="Update all publish instance's folder and task to match "
                    "the new folder and task",
            default=True,
        ),
    ]

    dialog = AttributeDefinitionsDialog(
        definitions, title="Saving to different context."
    )
    # Photoshop is not the Qt application that owns this dialog, so its main
    # window cannot be used as a parent. Keep the dialog on top instead, so
    # it cannot get hidden behind the Photoshop window.
    dialog.setWindowFlags(
        dialog.windowFlags() | QtCore.Qt.WindowStaysOnTopHint
    )
    try:
        if not dialog.exec_():
            return None

        options = dialog.get_values()
    finally:
        dialog.deleteLater()

    if options["instances"]:
        update_content_on_context_change()
