import os

from qtpy import QtWidgets

import pyblish.api

from ayon_core.lib import register_event_callback, Logger
from ayon_core.pipeline import (
    register_loader_plugin_path,
    register_creator_plugin_path,
    registered_host,
    AVALON_CONTAINER_ID,
    AYON_INSTANCE_ID,
    AVALON_INSTANCE_ID,
)
from ayon_core.settings import get_project_settings

from ayon_core.host import (
    HostBase,
    IWorkfileHost,
    ILoadHost,
    IPublishHost,
    ContextChangeReason,
)
# TODO: Import directly once 'package.py' requires an ayon-core version
#   with task in-use notification (ynput/ayon-core#2160). Until then the
#   addon also works with older ayon-core versions.
try:
    from ayon_core.host import ITaskInUseHost
except ImportError:
    class ITaskInUseHost:
        """Interface is not available in older ayon-core versions."""

from ayon_core.pipeline.load import any_outdated_containers
from ayon_core.tools.utils import get_ayon_qt_app
from ayon_photoshop import PHOTOSHOP_ADDON_ROOT

from . import lib
from .launch_logic import ConnectionNotEstablishedYet, DOC_CONTEXT_METADATA_ID

log = Logger.get_logger(__name__)

PLUGINS_DIR = os.path.join(PHOTOSHOP_ADDON_ROOT, "plugins")
PUBLISH_PATH = os.path.join(PLUGINS_DIR, "publish")
LOAD_PATH = os.path.join(PLUGINS_DIR, "load")
CREATE_PATH = os.path.join(PLUGINS_DIR, "create")
INVENTORY_PATH = os.path.join(PLUGINS_DIR, "inventory")


class PhotoshopHost(
    HostBase, IWorkfileHost, ILoadHost, IPublishHost, ITaskInUseHost
):
    name = "photoshop"
    workfile_extensions = [".psd", ".psb"]
    supports_new_workfile = True

    def install(self):
        """Install Photoshop-specific functionality needed for integration.

        This function is called automatically on calling
        `api.install(photoshop)`.
        """
        log.info("Installing OpenPype Photoshop...")
        pyblish.api.register_host("photoshop")

        pyblish.api.register_plugin_path(PUBLISH_PATH)
        register_loader_plugin_path(LOAD_PATH)
        register_creator_plugin_path(CREATE_PATH)

        register_event_callback("application.launched", on_application_launch)
        self._set_default_workfile_extension()

    def _set_default_workfile_extension(self) -> None:
        """Get the default workfile extension for the current project."""

        project_name = self.get_current_project_name()
        settings = get_project_settings(project_name)
        default_workfile_extension = settings["photoshop"]["default_workfile_extension"]
        if self.workfile_extensions[0] != default_workfile_extension:
            self.workfile_extensions.remove(default_workfile_extension)
            self.workfile_extensions.insert(0, default_workfile_extension)

    def open_workfile(self, filepath):
        lib.stub().open(filepath)
        return True

    def create_new_workfile(self, new_workfile_context):
        """Create a blank document in the context and make it active.

        The document is sized from the task resolution, other open documents
        are left untouched. The context is stored on the new document here,
        '_set_current_context' skips the 'workfile_new' context change
        because the previous document is still active at that point.

        Args:
            new_workfile_context (NewWorkfileContext): Target context of the
                new document.
        """
        folder_entity = new_workfile_context.folder_entity
        task_entity = new_workfile_context.task_entity
        lib.stub().create_document(
            name=f"{folder_entity['name']}_{task_entity['name']}",
            width=task_entity["attrib"]["resolutionWidth"],
            height=task_entity["attrib"]["resolutionHeight"],
        )
        self.set_active_document_context(
            new_workfile_context.project_name,
            folder_entity["path"],
            task_entity["name"],
        )

    @staticmethod
    def _psb_workfile_path(filepath: str) -> str:
        """Return the PSB variant of a workfile path."""
        root, ext = os.path.splitext(filepath)
        if ext.lower() == ".psd":
            return f"{root}.psb"
        return filepath

    @staticmethod
    def _is_same_path(dst_path, src_path) -> bool:
        """Compare paths the way Photoshop reports them back."""
        if not dst_path or not src_path:
            return dst_path == src_path

        def normalise(path):
            return os.path.normpath(path).replace("\\", "/").lower()

        return normalise(dst_path) == normalise(src_path)

    def _resolve_workfile_path(self, filepath):
        """Resolve the path Photoshop will save the workfile to.

        Photoshop converts the workfile to PSB when the document does not fit
        the PSD format. The requested path has to follow the conversion,
        otherwise the written file and the workfile entity registered by the
        Workfiles tool point at different files (the entity would be greyed
        out and the PSB file would not be registered at all).

        Only the cases Photoshop is guaranteed to convert are resolved here
        (a side above 'PSD_MAX_DIMENSION' px). The 2 GB limit can be hit at
        any resolution, there the path reported back by Photoshop is used.

        Args:
            filepath (Optional[str]): Requested workfile path, may be None to
                save in place.

        Returns:
            Optional[str]: Path the workfile should be saved to.
        """
        if not filepath:
            return filepath

        if lib.document_requires_psb():
            return self._psb_workfile_path(filepath)

        return filepath

    def save_workfile(self, filepath=None):
        """Save the active document, following a PSD -> PSB switch.

        Args:
            filepath (Optional[str]): Destination path. When not provided the
                document is saved in place, to the path it already has.

        Returns:
            Optional[str]: Path that was actually written.
        """
        if not filepath:
            # No destination: save in place, Photoshop keeps the current path.
            lib.stub().save()
            return self.get_current_workfile()

        resolved_path = self._resolve_workfile_path(filepath)
        _, ext = os.path.splitext(resolved_path)
        saved_path = lib.stub().saveAs(resolved_path, ext.lstrip("."), False)
        if saved_path and not self._is_same_path(saved_path, filepath):
            # Photoshop wrote another file than requested (the document does
            # not fit the PSD format), this is the only place where that is
            # known for sure.
            log.warning(
                "Document does not fit the PSD format, workfile was saved as "
                "'%s' instead of the requested '%s'.",
                saved_path,
                filepath,
            )
        return saved_path

    def save_workfile_with_context(
        self,
        filepath,
        folder_entity,
        task_entity,
        *,
        version=None,
        comment=None,
        description=None,
        prepared_data=None,
    ):
        resolved_path = self._resolve_workfile_path(filepath)
        if resolved_path != filepath:
            # Deliberately resolved up front so the workfile entity matches
            # the file Photoshop will write; the artist still needs to know
            # that the workfile is not the requested .psd.
            log.warning(
                "Document is larger than %s px, workfile is saved as '%s' "
                "instead of '%s'.",
                lib.PSD_MAX_DIMENSION,
                resolved_path,
                filepath,
            )
            filepath = resolved_path
            rootless_path = getattr(prepared_data, "rootless_path", None)
            if rootless_path:
                prepared_data.rootless_path = self._psb_workfile_path(
                    rootless_path
                )

        super().save_workfile_with_context(
            filepath,
            folder_entity,
            task_entity,
            version=version,
            comment=comment,
            description=description,
            prepared_data=prepared_data,
        )

    def get_current_workfile(self):
        try:
            full_name = lib.stub().get_active_document_full_name()
            if full_name and full_name != "null":
                return os.path.normpath(full_name).replace("\\", "/")
        except Exception:
            pass

        return None

    def workfile_has_unsaved_changes(self):
        if self.get_current_workfile():
            return not lib.stub().is_saved()

        return False

    def get_workfile_extensions(self):
        return self.workfile_extensions

    def get_containers(self):
        return ls()

    def _get_doc_context_metadata(self):
        """Read project/folder/task stored in the active documen.

        Returns:
            dict: With keys 'project_name'/'folder_path'/'task_name' if the
                active document was stamped with a context, empty dict
                otherwise (no active document, or never stamped yet).
        """
        stub = _get_stub()
        if stub is None:
            return {}

        try:
            layers_meta = stub.get_layers_metadata()
        except Exception:
            log.warning(
                "Failed to read doc-context metadata", exc_info=True
            )
            return {}

        return _find_doc_context_metadata(layers_meta)

    def get_current_project_name(self):
        context = self.get_current_context()
        return context["project_name"]

    def get_current_folder_path(self):
        context = self.get_current_context()
        return context["folder_path"]

    def get_current_task_name(self):
        context = self.get_current_context()
        return context["task_name"]

    def get_current_context(self):
        return _get_doc_context(self._get_doc_context_metadata())

    def get_task_usage_contexts(self):
        """Contexts of all documents opened in Photoshop.

        Each document stores its own context, so the artist can work on
        more tasks at the same time. Active document is first, so a task
        with more opened documents is claimed with the active one.

        Returns:
            list[TaskUsageContext]: Context of each opened document.
        """
        from ayon_core.pipeline.workfile.task_usage import TaskUsageContext

        documents = lib.stub().get_documents()
        if not documents:
            return super().get_task_usage_contexts()

        output = []
        for document in sorted(documents, key=lambda doc: not doc["active"]):
            context = _get_doc_context(
                _find_doc_context_metadata(document["metadata"])
            )
            output.append(
                TaskUsageContext(
                    context["project_name"],
                    context["folder_path"],
                    context["task_name"],
                    document["path"],
                )
            )
        return output

    def set_active_document_context(
        self,
        project_name: str,
        folder_path: str,
        task_name: str,
    ) -> None:
        """Persist project/folder/task into the active document's metadata.

        This is the single place writing DOC_CONTEXT_METADATA_ID — the
        source of truth read back by get_current_context() for whichever
        document happens to be active — kept separate from ayon-core's
        'publish_context'.

        Args:
            project_name (str): Name of the project.
            folder_path (str): Path of the folder.
            task_name (str): Name of the task.
        """
        stub = _get_stub()
        if stub is None:
            return

        items = [
            item
            for item in stub.get_layers_metadata()
            if item.get("id") != DOC_CONTEXT_METADATA_ID
        ]
        doc_context = {
            "id": DOC_CONTEXT_METADATA_ID,
            "project_name": project_name,
            "folder_path": folder_path,
            "task_name": task_name,
        }
        stub.imprint(doc_context["id"], doc_context, items_meta=items)

    def _set_current_context(self, context_change_data):
        """Store the new context directly on the active document.

        Skipped for workfile_open and workfile_new: at this point the target
        workfile has not been opened or created yet, so the active document
        is still the previous one — stamping here would corrupt it.
        _after_workfile_open and create_new_workfile handle those cases once
        the new document is actually active.
        """
        if context_change_data.reason in {
            ContextChangeReason.workfile_open,
            # 'workfile_new' is missing in ayon-core 1.11.0 and older
            getattr(
                ContextChangeReason,
                "workfile_new",
                ContextChangeReason.workfile_open,
            ),
        }:
            return

        self.set_active_document_context(
            context_change_data.project_entity["name"],
            context_change_data.folder_entity["path"],
            context_change_data.task_entity["name"],
        )

    def _after_workfile_open(self, open_workfile_context):
        """Stamp context onto the document once it is actually active."""
        self.set_active_document_context(
            open_workfile_context.project_entity["name"],
            open_workfile_context.folder_entity["path"],
            open_workfile_context.task_entity["name"],
        )

    def _before_workfile_save(self, save_workfile_context):
        """Handle the target context before the workfile is saved.

        The active document stores its AYON context, so it is stamped with
        the context the workfile is saved into. When the save changes the
        context the stamping is intentionally left to '_set_current_context'
        (called by ayon-core while saving) so that the change is detected and
        '_after_context_change' can offer to update the publish instances.
        For an unchanged context the document is stamped here, because
        ayon-core does nothing for a context that did not change - the
        document might not have any context stored yet (e.g. a blank
        document created in Photoshop).

        Args:
            save_workfile_context (SaveWorkfileContext): Workfile path with
                the target folder and task context.
        """
        current_context = self.get_current_context()
        context_changed = (
            current_context.get("folder_path")
            != save_workfile_context.folder_entity["path"]
            or current_context.get("task_name")
            != save_workfile_context.task_entity["name"]
        )
        if context_changed:
            return

        self.set_active_document_context(
            save_workfile_context.project_entity["name"],
            save_workfile_context.folder_entity["path"],
            save_workfile_context.task_entity["name"],
        )

    def _after_context_change(self, context_change_data):
        """Offer to update the instances when saving changed the context.

        Called by ayon-core after the context changed in the host. Only a
        context change caused by saving the workfile is handled here, the
        artist is asked whether the existing publish instances should be
        moved to the new folder and task.

        Args:
            context_change_data (ContextChangeData): Data about the context
                change (project, folder, task and reason).
        """
        super()._after_context_change(context_change_data)
        if context_change_data.reason != ContextChangeReason.workfile_save:
            return

        try:
            lib.prompt_reset_context()
        except Exception:
            # Updating the instances must never block saving the workfile.
            log.warning(
                "Failed to update the publish instances to the new context.",
                exc_info=True,
            )

    def store_global_context_to_active_document(self):
        """Stamp the current global (env-based) context onto the active
        document.

        Used for the very first document opened at Photoshop startup.
        """
        context = super().get_current_context()
        self.set_active_document_context(
            context["project_name"],
            context["folder_path"],
            context["task_name"],
        )

    def get_context_data(self):
        """Get stored values for context (validation enable/disable etc)"""
        meta = _get_stub().get_layers_metadata()
        for item in meta:
            if item.get("id") == "publish_context":
                item.pop("id")
                return item
        return {}

    def update_context_data(self, data, changes):
        """Store value needed for context"""
        item = data
        item["id"] = "publish_context"
        _get_stub().imprint(item["id"], item)

    def list_instances(self):
        """List all created instances to publish from current workfile.

        Pulls from File > File Info

        Returns:
            (list) of dictionaries matching instances format
        """
        stub = _get_stub()

        if not stub:
            return []

        instances = []
        layers_meta = stub.get_layers_metadata()
        if layers_meta:
            for instance in layers_meta:
                if instance.get("id") in {
                    AYON_INSTANCE_ID, AVALON_INSTANCE_ID
                }:
                    instances.append(instance)

        return instances

    def remove_instance(self, instance):
        """Remove instance from current workfile metadata.

        Updates metadata of current file in File > File Info and removes
        icon highlight on group layer.

        Args:
            instance (dict): instance representation from subsetmanager model
        """
        stub = _get_stub()

        if not stub:
            return

        inst_id = instance.get("instance_id") or instance.get("uuid")  # legacy
        if not inst_id:
            log.warning("No instance identifier for {}".format(instance))
            return

        stub.remove_instance(inst_id)

        if instance.get("members"):
            item = stub.get_layer(instance["members"][0])
            if item:
                stub.rename_layer(item.id,
                                  item.name.replace(stub.PUBLISH_ICON, ''))


def check_inventory():
    if not any_outdated_containers():
        return

    # Warn about outdated containers.
    _app = get_ayon_qt_app()

    message_box = QtWidgets.QMessageBox()
    message_box.setIcon(QtWidgets.QMessageBox.Warning)
    msg = "There are outdated containers in the scene."
    message_box.setText(msg)
    message_box.exec_()


def on_application_launch():
    check_inventory()

    # The very first document at Photoshop startup is opened natively via a
    # command-line argument (see pre_launch_args.py), before the CEP
    # extension even connects. It never goes through PhotoshopHost's
    # open_workfile()/set_context route, so it is otherwise never stamped
    # with a doc-context entry. At this point the environment already
    # holds the correct folder_path/task_name (set by AYON before Photoshop
    # was launched), so stamp it now that the connection is established.
    host = registered_host()
    host.store_global_context_to_active_document()


def ls():
    """Yields containers from active Photoshop document

    This is the host-equivalent of api.ls(), but instead of listing
    assets on disk, it lists assets already loaded in Photoshop; once loaded
    they are called 'containers'

    Yields:
        dict: container

    """
    try:
        stub = lib.stub()  # only after Photoshop is up
    except ConnectionNotEstablishedYet:
        print("Not connected yet, ignoring")
        return

    if not stub.get_active_document_name():
        return

    layers_meta = stub.get_layers_metadata()  # minimalize calls to PS
    for layer in stub.get_layers():
        data = stub.read(layer, layers_meta)

        # Skip non-tagged layers.
        if not data:
            continue

        # Filter to only containers.
        if "container" not in data["id"]:
            continue

        # Append transient data
        data["objectName"] = layer.name.replace(stub.LOADED_ICON, '')
        data["layer"] = layer

        yield data


def _find_doc_context_metadata(layers_meta):
    """Find doc-context entry in metadata of a document.

    Args:
        layers_meta (list[dict]): Metadata of a document.

    Returns:
        dict: Doc-context entry, empty dict if the document was never
            stamped with a context.
    """
    for item in layers_meta:
        if item.get("id") == DOC_CONTEXT_METADATA_ID:
            return item
    return {}


def _get_doc_context(doc_context):
    """Context of a document from its doc-context entry.

    Args:
        doc_context (dict): Doc-context entry of the document.

    Returns:
        dict[str, Optional[str]]: Context with 'project_name',
            'folder_path' and 'task_name'.
    """
    project_name = doc_context.get("project_name")
    if project_name:
        return {
            "project_name": project_name,
            "folder_path": doc_context["folder_path"],
            "task_name": doc_context["task_name"],
        }
    # Older workfiles might not have stored the context
    # - can happen if workfile was not opened using
    #   AYON workfile api
    return {
        "project_name": os.environ.get("AYON_PROJECT_NAME"),
        "folder_path": os.environ.get("AYON_FOLDER_PATH"),
        "task_name": os.environ.get("AYON_TASK_NAME"),
    }


def _get_stub():
    """Handle pulling stub from PS to run operations on host

    Returns:
        (PhotoshopServerStub) or None
    """
    try:
        stub = lib.stub()  # only after Photoshop is up
    except ConnectionNotEstablishedYet:
        print("Not connected yet, ignoring")
        return

    if not stub.get_active_document_name():
        return

    return stub


def containerise(
    name, namespace, layer, context, loader=None, suffix="_CON"
):
    """Imprint layer with metadata

    Containerisation enables a tracking of version, author and origin
    for loaded assets.

    Arguments:
        name (str): Name of resulting assembly
        namespace (str): Namespace under which to host container
        layer (PSItem): Layer to containerise
        context (dict): Asset information
        loader (str, optional): Name of loader used to produce this container.
        suffix (str, optional): Suffix of container, defaults to `_CON`.

    Returns:
        container (str): Name of container assembly
    """
    layer.name = name + suffix

    data = {
        "schema": "openpype:container-2.0",
        "id": AVALON_CONTAINER_ID,
        "name": name,
        "namespace": namespace,
        "loader": str(loader),
        "representation": context["representation"]["id"],
        "members": [str(layer.id)],
        "project_name": context["project"]["name"],
    }
    stub = lib.stub()
    stub.imprint(layer.id, data)

    return layer


def cache_and_get_instances(creator):
    """Cache instances in shared data.

    Storing all instances as a list as legacy instances might be still present.
    Args:
        creator (Creator): Plugin which would like to get instances from host.
    Returns:
        List[]: list of all instances stored in metadata
    """
    shared_key = "openpype.photoshop.instances"
    if shared_key not in creator.collection_shared_data:
        creator.collection_shared_data[shared_key] = \
            creator.host.list_instances()
    return creator.collection_shared_data[shared_key]
