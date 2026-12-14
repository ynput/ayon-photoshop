import asyncio
import collections
import os
from pathlib import Path
import platform
import subprocess
import threading

from wsrpc_aiohttp import (
    WebSocketRoute,
    WebSocketAsync
)

import ayon_api
from qtpy import QtCore

from ayon_core.lib import Logger
from ayon_core.lib.events import emit_event, register_event_callback
from ayon_core.pipeline import (
    registered_host,
    Anatomy,
)
from ayon_core.pipeline.workfile import (
    get_workfile_template_key_from_context,
    get_last_workfile,
)
from ayon_core.pipeline.template_data import get_template_data_with_names
from ayon_core.tools.utils import host_tools
# TODO: Import directly once 'package.py' requires an ayon-core version
#   with task in-use notification (ynput/ayon-core#2160). Until then the
#   addon also works with older ayon-core versions.
try:
    from ayon_core.pipeline.workfile.task_usage import sync_task_usage
except ImportError:
    sync_task_usage = None

from .webserver import WebServerTool
from .ws_stub import PhotoshopServerStub

log = Logger.get_logger(__name__)

console_window = None


class ConnectionNotEstablishedYet(Exception):
    pass


# Metadata id used to persist AYON context (project, folder and task)
#     of a photoshop document.
DOC_CONTEXT_METADATA_ID = "ayon_photoshop_doc_context"


class MainThreadItem:
    """Structure to store information about callback in main thread.

    Item should be used to execute callback in main thread which may be needed
    for execution of Qt objects.

    Item store callback (callable variable), arguments and keyword arguments
    for the callback. Item hold information about it's process.
    """
    not_set = object()

    def __init__(self, callback, *args, **kwargs):
        self._done = False
        self._exception = self.not_set
        self._result = self.not_set
        self._callback = callback
        self._args = args
        self._kwargs = kwargs

    @property
    def done(self):
        return self._done

    @property
    def exception(self):
        return self._exception

    @property
    def result(self):
        return self._result

    def execute(self):
        """Execute callback and store its result.

        Method must be called from main thread. Item is marked as `done`
        when callback execution finished. Store output of callback of exception
        information when callback raises one.
        """
        log.debug("Executing process in main thread")
        if self.done:
            log.warning("- item is already processed")
            return

        log.info("Running callback: {}".format(str(self._callback)))
        try:
            result = self._callback(*self._args, **self._kwargs)
            self._result = result

        except Exception as exc:
            self._exception = exc

        finally:
            self._done = True


def stub():
    """
        Convenience function to get server RPC stub to call methods directed
        for host (Photoshop).
        It expects already created connection, started from client.
        Currently created when panel is opened (PS: Window>Extensions>Avalon)
    :return: <PhotoshopClientStub> where functions could be called from
    """
    ps_stub = PhotoshopServerStub()
    if not ps_stub.client:
        raise ConnectionNotEstablishedYet("Connection is not created yet")

    return ps_stub


def raise_window_to_front(window):
    """Restore a minimized window and bring it in front of Photoshop.

    Panel clicks go to Photoshop, so this process does not own the
    foreground and Windows ignores 'activateWindow', leaving the window
    behind Photoshop. Briefly making the window stay on top lifts it above
    Photoshop without it staying on top afterwards.

    Args:
        window (QtWidgets.QWidget): Window to bring to the front.
    """
    window.setWindowState(
        (window.windowState() & ~QtCore.Qt.WindowMinimized)
        | QtCore.Qt.WindowActive
    )
    handle = window.windowHandle()
    flags = handle.flags()
    handle.setFlags(flags | QtCore.Qt.WindowStaysOnTopHint)
    handle.setFlags(flags)
    window.raise_()
    window.activateWindow()


def show_tool_by_name(tool_name):
    kwargs = {}
    if tool_name == "loader":
        kwargs["use_context"] = True

    window = host_tools.show_tool_by_name(tool_name, **kwargs)
    if window is not None:
        raise_window_to_front(window)


class ProcessLauncher(QtCore.QObject):
    route_name = "Photoshop"
    _main_thread_callbacks = collections.deque()
    # Seconds to wait for Photoshop to quit before killing it
    close_timeout = 30

    def __init__(self, subprocess_args):
        self._subprocess_args = subprocess_args
        self._log = None

        super(ProcessLauncher, self).__init__()

        # Keep track if launcher was already started
        self._started = False

        self._process = None
        self._websocket_server = None

        start_process_timer = QtCore.QTimer()
        start_process_timer.setInterval(100)

        loop_timer = QtCore.QTimer()
        loop_timer.setInterval(200)

        start_process_timer.timeout.connect(self._on_start_process_timer)
        loop_timer.timeout.connect(self._on_loop_timer)

        self._start_process_timer = start_process_timer
        self._loop_timer = loop_timer

        self._application_close_callback = (
            lambda: ProcessLauncher.execute_in_main_thread(self.close)
        )
        register_event_callback(
            "application.close", self._application_close_callback
        )

    @property
    def log(self):
        if self._log is None:
            self._log = Logger.get_logger(
                "{}-launcher".format(self.route_name)
            )
        return self._log

    @property
    def websocket_server_is_running(self):
        if self._websocket_server is not None:
            return self._websocket_server.is_running
        return False

    @property
    def is_process_running(self):
        if self._process is not None:
            return self._process.poll() is None
        return False

    @property
    def is_host_connected(self):
        """Returns True if connected, False if app is not running at all."""
        if not self.is_process_running:
            return False

        try:
            _stub = stub()
            if _stub:
                return True
        except Exception:
            pass

        return None

    @classmethod
    def execute_in_main_thread(cls, callback, *args, **kwargs):
        item = MainThreadItem(callback, *args, **kwargs)
        cls._main_thread_callbacks.append(item)
        return item

    def start(self):
        if self._started:
            return
        self.log.info("Started launch logic of Photoshop")
        self._started = True
        self._start_process_timer.start()

    def close(self):
        """Quit Photoshop through its API, kill it after a timeout."""
        if self.is_host_connected:
            self.log.info("Closing Photoshop")
            # The call does not return while a modal dialog is open in
            #   Photoshop, so do not wait for it longer than the timeout
            threading.Thread(target=self._quit_host, daemon=True).start()
            try:
                self._process.wait(timeout=self.close_timeout)
            except subprocess.TimeoutExpired:
                self.log.warning(
                    "Photoshop did not close within %s seconds,"
                    " killing it",
                    self.close_timeout,
                )
        self.exit()

    def _quit_host(self):
        try:
            stub().close()
        except Exception:
            self.log.warning(
                "Failed to close Photoshop through its API", exc_info=True
            )

    def exit(self):
        """ Exit whole application. """
        if self._start_process_timer.isActive():
            self._start_process_timer.stop()
        if self._loop_timer.isActive():
            self._loop_timer.stop()

        if self._websocket_server is not None:
            self._websocket_server.stop()

        if self._process:
            self._process.kill()
            self._process.wait()

        QtCore.QCoreApplication.exit()

    def _on_loop_timer(self):
        # TODO find better way and catch errors
        # Run only callbacks that are in queue at the moment
        cls = self.__class__
        for _ in range(len(cls._main_thread_callbacks)):
            if cls._main_thread_callbacks:
                item = cls._main_thread_callbacks.popleft()
                item.execute()

        if not self.is_process_running:
            self.log.info("Host process is not running. Closing")
            self.exit()

        elif not self.websocket_server_is_running:
            self.log.info("Websocket server is not running. Closing")
            self.exit()

    def _on_start_process_timer(self):
        # TODO add try except validations for each part in this method
        # Start server as first thing
        if self._websocket_server is None:
            self._init_server()
            return

        # TODO add waiting time
        # Wait for webserver
        if not self.websocket_server_is_running:
            return

        # Start application process
        if self._process is None:
            self._start_process()
            self.log.info("Waiting for host to connect")
            return

        # TODO add waiting time
        # Wait until host is connected
        if self.is_host_connected:
            self._start_process_timer.stop()
            self._loop_timer.start()
        elif (
            not self.is_process_running
            or not self.websocket_server_is_running
        ):
            self.exit()

    def _init_server(self):
        if self._websocket_server is not None:
            return

        self.log.debug(
            "Initialization of websocket server for host communication"
        )

        self._websocket_server = websocket_server = WebServerTool()
        if websocket_server.port_occupied(
            websocket_server.host_name,
            websocket_server.port
        ):
            # Recover the workfile the source process actually intended to
            # open (if any) from the launch args, so the already-running
            # instance opens that file instead of guessing "last workfile".
            workfile_path = None
            for arg in self._subprocess_args:
                if Path(arg).suffix.lower() in (".psb", ".psd"):
                    workfile_path = arg

            self.log.info(
                "Server already running, sending actual context and exit."
            )
            asyncio.run(websocket_server.send_context_change(
                self.route_name, workfile_path
            ))
            self.exit()
            return

        # Add Websocket route
        websocket_server.add_route("*", "/ws/", WebSocketAsync)
        # Add after effects route to websocket handler

        print("Adding {} route".format(self.route_name))
        WebSocketAsync.add_route(
            self.route_name, PhotoshopRoute
        )
        self.log.info("Starting websocket server for host communication")
        websocket_server.start_server()

    def _start_process(self):
        if self._process is not None:
            return
        self.log.info("Starting host process")
        try:
            args = list(self._subprocess_args)
            if platform.system().lower() == "darwin":
                args.insert(0, "arch")
                args.insert(1, "-x86_64")

            self._process = subprocess.Popen(
                args,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL
            )
        except Exception:
            self.log.info("exce", exc_info=True)
            self.exit()


def show_script_editor():
    from ayon_core.tools.console_interpreter import InterpreterController
    from ayon_core.tools.console_interpreter.ui import ConsoleInterpreterWindow

    # Global so it doesn't get garbage collected instantly
    global console_window
    if console_window is None:
        controller = InterpreterController(name="photoshop")
        console_window = ConsoleInterpreterWindow(controller)
        console_window.setWindowTitle("Python Script Editor - PS")
        console_window.setWindowFlags(
            console_window.windowFlags() |
            QtCore.Qt.Dialog |
            QtCore.Qt.WindowMinimizeButtonHint)
    console_window.show()
    raise_window_to_front(console_window)


class PhotoshopRoute(WebSocketRoute):
    """
        One route, mimicking external application (like Harmony, etc).
        All functions could be called from client.
        'do_notify' function calls function on the client - mimicking
            notification after long running job on the server or similar
    """
    instance = None
    _application_launched_emitted = False

    def init(self, **kwargs):
        # Python __init__ must be return "self".
        # This method might return anything.
        log.debug("someone called Photoshop route")
        self.instance = self
        return kwargs

    # server functions
    async def ping(self):
        log.debug("someone called Photoshop route ping")
        if not PhotoshopRoute._application_launched_emitted:
            PhotoshopRoute._application_launched_emitted = True
            ProcessLauncher.execute_in_main_thread(
                lambda: emit_event("application.launched")
            )

    async def documents_changed(self):
        """Document was opened, created, switched, closed or saved."""
        if sync_task_usage is not None:
            ProcessLauncher.execute_in_main_thread(sync_task_usage)

    # This method calls function on the client side
    # client functions
    async def set_context(self, project, folder, task, workfile):
        """
            Sets 'project' and 'folder' to envs, eg. setting context.

        Opens 'workfile' if given and it exists, otherwise opens the last
        workfile from that context if one exists.

        If neither exists, a new blank document is created (sized from the
        target task's resolution attributes) and saved as under this
        context's own workfile path.

        Args:
            project (str)
            folder (str)
            task (str)
            workfile (Optional[str]): Specific workfile the source process
                wants opened in this context, instead of guessing the last
                workfile. May not exist (e.g. new context).
        """
        log.info("Setting context change")
        log.info(
            f"project {project} folder {folder} task {task} "
            f"workfile {workfile}"
        )

        folder_entity = ayon_api.get_folder_by_path(project, folder)
        task_entity = ayon_api.get_task_by_name(
            project, folder_entity["id"], task
        )

        def _apply_context_change():
            host = registered_host()

            target_workfile = workfile
            if not target_workfile:
                target_workfile = self._get_last_workfile_path(
                    project, folder, task
                )

            if target_workfile and os.path.exists(target_workfile):
                host.open_workfile_with_context(
                    target_workfile, folder_entity, task_entity
                )
                return

            # No workfile exists yet for this context. Create a blank
            # document sized from the target task's own resolution
            # attributes, then save it into this context's workfile path -
            # the previously active document is never touched.
            width = task_entity["attrib"]["resolutionWidth"]
            height = task_entity["attrib"]["resolutionHeight"]
            stub().create_document(
                name=Path(target_workfile).stem,
                width=width,
                height=height,
            )
            host.set_active_document_context(project, folder, task)
            host.save_workfile_with_context(
                target_workfile, folder_entity, task_entity
            )

        ProcessLauncher.execute_in_main_thread(_apply_context_change)


    async def read(self):
        log.debug("photoshop.read client calls server server calls "
                  "photoshop client")
        return await self.socket.call('photoshop.read')

    # panel routes for tools
    async def workfiles_route(self):
        self._tool_route("workfiles")

    async def loader_route(self):
        self._tool_route("loader")

    async def publish_route(self):
        self._tool_route("publisher")

    async def sceneinventory_route(self):
        self._tool_route("sceneinventory")

    async def experimental_tools_route(self):
        self._tool_route("experimental_tools")

    async def scripteditor_route(self):
        ProcessLauncher.execute_in_main_thread(show_script_editor)

    def _tool_route(self, _tool_name):
        """The address accessed when clicking on the buttons."""

        ProcessLauncher.execute_in_main_thread(show_tool_by_name, _tool_name)

        # Required return statement.
        return "nothing"

    def _get_last_workfile_path(self, project_name, folder_path, task_name):
        """Returns last workfile path if exists"""
        host = registered_host()
        host_name = "photoshop"
        template_key = get_workfile_template_key_from_context(
            project_name,
            folder_path,
            task_name,
            host_name,
        )
        anatomy = Anatomy(project_name)

        data = get_template_data_with_names(
            project_name, folder_path, task_name, host_name
        )
        data["root"] = anatomy.roots

        work_template = anatomy.get_template_item("work", template_key)

        # Define saving file extension
        extensions = host.get_workfile_extensions()

        work_root = work_template["directory"].format_strict(data)
        file_template = work_template["file"].template
        last_workfile_path = get_last_workfile(
            work_root, file_template, data, extensions, True
        )

        return last_workfile_path
