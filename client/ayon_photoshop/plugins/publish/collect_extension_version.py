import inspect
import os
import xml.etree.ElementTree as ET
from zipfile import ZipFile

import pyblish.api

from ayon_photoshop import api, PHOTOSHOP_ADDON_ROOT

from ayon_core.pipeline import PublishError


DOCS_URL = (
    "https://help.ayon.app/articles/7712931-working-with-photoshop-in-ayon"
)


class CollectExtensionVersion(pyblish.api.ContextPlugin):
    """Compare the installed AYON extension with the addon's `extension.zxp`.

    The pre-launch hook installs `api/extension.zxp` when Photoshop is
    launched from AYON with the 'Install AYON Extension' setting enabled.
    A different version means the installed extension does not match this
    addon, which might not work properly.
    """
    # This technically should be a validator, but other collectors might be
    # impacted with usage of obsolete extension, so collector that runs first
    # was chosen
    order = pyblish.api.CollectorOrder - 0.5
    label = "Collect extension version"
    hosts = ["photoshop"]

    optional = True
    active = True

    def process(self, context):
        installed_version = api.stub().get_extension_version()

        zxp_path = os.path.join(PHOTOSHOP_ADDON_ROOT, "api", "extension.zxp")
        with ZipFile(zxp_path, "r") as archive:
            with archive.open("CSXS/manifest.xml") as manifest:
                expected_version = (
                    ET.parse(manifest)
                    .getroot()
                    .attrib.get("ExtensionBundleVersion")
                )

        self.log.debug(
            f"Installed extension version: {installed_version}, "
            f"expected: {expected_version}"
        )
        if installed_version == expected_version:
            return

        installed_label = installed_version or "unknown"
        raise PublishError(
            "AYON extension version mismatch: installed"
            f" {installed_label}, expected {expected_version}.",
            title="AYON extension version mismatch",
            description=inspect.cleandoc(f"""
                ### AYON extension version mismatch

                The AYON extension installed in Photoshop has version
                **{installed_label}** but the AYON Photoshop addon expects
                version **{expected_version}**. The extension might not
                work properly.

                Close Photoshop and start it again from the AYON launcher
                to install the matching extension automatically. This
                requires the Photoshop setting **Install AYON Extension**
                to be enabled.

                If the mismatch remains, install `{zxp_path}` manually
                with an extension manager, see <{DOCS_URL}>
            """),
        )
