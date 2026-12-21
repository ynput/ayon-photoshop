import re

from typing import Optional, Protocol
import pyblish.api
from dataclasses import dataclass
from ayon_core.lib import BoolDef, MaterialSymbolsIcon
from ayon_core.pipeline import (
    Creator,
    CreatedInstance,
    CreatorError
)
from ayon_core.lib import prepare_template_data
from ayon_core.pipeline.create import PRODUCT_NAME_ALLOWED_SYMBOLS
from ayon_photoshop import api
from ayon_photoshop.api.pipeline import cache_and_get_instances
from ayon_photoshop.lib import clean_product_name


class PhotoshopItem(Protocol):
    """Protocol for Photoshop item (layer or group)."""
    # Layer id
    id: int
    # Whether this layer is a group
    group: bool
    # name of the layer
    name: str
    # Full path to layer
    long_name: list[str]
    # Parent layer ids
    parents: list[int]


@dataclass
class ImageGroupData:
    """Dataclass to hold information about the group created by the ImageCreator."""
    group: PhotoshopItem
    group_created_by_creator: bool = False
    source_layer_name: Optional[str] = None


class ImageCreator(Creator):
    """Creates image instance for publishing.

    Result of 'image' instance is image of all visible layers, or image(s) of
    selected layers.
    """
    identifier = "image"
    label = "Image"
    icon = MaterialSymbolsIcon("imagesmode")
    product_base_type = "image"
    product_type = product_base_type
    description = "Image creator"
    settings_category = "photoshop"

    # Settings
    default_variants = ""
    mark_for_review = False
    active_on_create = True
    use_layer_name = True
    enforce_layer_name = False

    def create(self, product_name_from_ui, data, pre_create_data):
        groups_to_create: list[ImageGroupData] = []
        top_layers_to_wrap = []
        create_empty_group = False

        stub = api.stub()  # only after PS is up
        if pre_create_data.get("use_selection"):
            try:
                top_level_selected_items = stub.get_selected_layers()
            except ValueError:
                raise CreatorError("Cannot group locked Background layer!")

            only_single_item_selected = len(top_level_selected_items) == 1
            if (
                    only_single_item_selected or
                    pre_create_data.get("create_multiple")):
                for selected_item in top_level_selected_items:
                    if selected_item.group:
                        groups_to_create.append(ImageGroupData(
                            group=selected_item,
                            group_created_by_creator=False,
                        ))
                    else:
                        top_layers_to_wrap.append(selected_item)
            else:
                group = stub.group_selected_layers(product_name_from_ui)
                groups_to_create.append(ImageGroupData(
                    group=group,
                    group_created_by_creator=True,
                ))
        else:
            try:
                stub.select_layers(stub.get_layers())
                group = stub.group_selected_layers(product_name_from_ui)
            except ValueError:
                raise CreatorError("Cannot group locked Background layer!")

            groups_to_create.append(ImageGroupData(
                group=group,
                group_created_by_creator=True,
            ))

        # create empty group if nothing selected
        if not groups_to_create and not top_layers_to_wrap:
            group = stub.create_group(product_name_from_ui)
            groups_to_create.append(ImageGroupData(
                group=group,
                group_created_by_creator=True,
            ))
            create_empty_group = True

        # wrap each top level layer into separate new group
        for layer in top_layers_to_wrap:
            stub.select_layers([layer])
            group = stub.group_selected_layers(product_name_from_ui)
            groups_to_create.append(ImageGroupData(
                group=group,
                group_created_by_creator=True,
                source_layer_name=layer.name,
            ))

        layer_name = ''
        # use artist chosen option OR force layer if more products are created
        # to differentiate them
        use_layer_name = (
            self.enforce_layer_name
            or pre_create_data.get("use_layer_name", self.use_layer_name)
            or len(groups_to_create) > 1
        )

        product_type = data.get("productType")
        if not product_type:
            product_type = self.product_base_type

        for created_group_data in groups_to_create:
            name = created_group_data.group.name
            product_name = product_name_from_ui  # reset to name from creator UI
            layer_names_in_hierarchy = []
            created_group_name = self._clean_highlights(stub, name)

            if use_layer_name:
                layer_name_source = (
                    created_group_data.source_layer_name
                    if created_group_data.source_layer_name is not None
                    else created_group_data.group.name
                )
                layer_name = re.sub(
                    "[^{}]+".format(PRODUCT_NAME_ALLOWED_SYMBOLS),
                    "",
                    layer_name_source
                )
                if (
                    layer_name_source != product_name_from_ui
                    and "{layer}" not in product_name.lower()
                ):
                    product_name += "{Layer}"

            layer_fill = prepare_template_data({"layer": layer_name})
            product_name = product_name.format(**layer_fill)
            product_name = clean_product_name(product_name)

            if created_group_data.group.long_name:
                for directory in created_group_data.group.long_name[::-1]:
                    name = self._clean_highlights(stub, directory)
                    layer_names_in_hierarchy.append(name)

            data_update = {
                "productName": product_name,
                "members": [str(created_group_data.group.id)],
                "layer_name": layer_name,
                "long_name": "_".join(layer_names_in_hierarchy),
                "group_created_by_creator": (
                    created_group_data.group_created_by_creator
                ),
            }
            data.update(data_update)

            mark_for_review = (pre_create_data.get("mark_for_review") or
                               self.mark_for_review)
            creator_attributes = {"mark_for_review": mark_for_review}
            data.update({"creator_attributes": creator_attributes})

            if not self.active_on_create:
                data["active"] = False

            new_instance = CreatedInstance(
                product_base_type=self.product_base_type,
                product_type=product_type,
                product_name=product_name,
                data=data,
                creator=self,
            )

            stub.imprint(new_instance.get("instance_id"),
                         new_instance.data_to_store())
            self._add_instance_to_context(new_instance)
            # reusing existing group, need to rename afterwards
            if not create_empty_group:
                stub.rename_layer(created_group_data.group.id,
                                  stub.PUBLISH_ICON + created_group_name)

    def collect_instances(self):
        for instance_data in cache_and_get_instances(self):
            # legacy instances have family=='image'
            creator_id = (instance_data.get("creator_identifier") or
                          instance_data.get("family"))

            if creator_id == self.identifier:
                instance_data = self._handle_legacy(instance_data)
                instance = CreatedInstance.from_existing(
                    instance_data, self
                )
                self._add_instance_to_context(instance)

    def update_instances(self, update_list):
        self.log.debug("update_list:: {}".format(update_list))
        for created_inst, _changes in update_list:
            if created_inst.get("layer"):
                # not storing PSItem layer to metadata
                created_inst.pop("layer")
            api.stub().imprint(created_inst.get("instance_id"),
                               created_inst.data_to_store())

    def remove_instances(self, instances):
        self._delete_instances_groups(instances)
        for instance in instances:
            self.host.remove_instance(instance)
            self._remove_instance_from_context(instance)

    def get_pre_create_attr_defs(self):
        output = [
            BoolDef("use_selection", default=True,
                    label="Create only for selected"),
            BoolDef("create_multiple",
                    default=True,
                    label="Create separate instance for each selected"),
            BoolDef("use_layer_name",
                    default=self.use_layer_name or self.enforce_layer_name,
                    label="Use layer name in product",
                    visible=not self.enforce_layer_name
            ),
            BoolDef(
                "mark_for_review",
                label="Create separate review",
                default=False
            )
        ]
        return output

    def get_instance_attr_defs(self):
        return [
            BoolDef(
                "mark_for_review",
                label="Review"
            )
        ]

    def get_detail_description(self):
        return """Creator for Image instances

        Main publishable item in Photoshop will be of `image` product.
        Result of this item (instance) is picture that could be loaded and
        used in another DCCs (for example as single layer in composition in
        AfterEffects, reference in Maya etc).

        There are couple of options what to publish:
        - separate image per selected layer (or group of layers)
        - one image for all selected layers
        - all visible layers (groups) flattened into single image

        In most cases you would like to keep `Create only for selected`
        toggled on and select what you would like to publish.
        Toggling this option off will allow you to create instance for all
        visible layers without a need to select them explicitly.

        Use 'Create separate instance for each selected' to create separate
        images per selected layer (group of layers).

        'Use layer name in product' will explicitly add layer name into
        product name. Position of this name is configurable in
        `project_settings/global/tools/creator/product_name_profiles`.
        If layer placeholder ({layer}) is not used in `product_name_profiles`
        but layer name should be used (set explicitly in UI or implicitly if
        multiple images should be created), it is added in capitalized form
        as a suffix to product name.

        Each image could have its separate review created if necessary via
        `Create separate review` toggle.
        But more use case is to use separate `review` instance to create review
        from all published items.
        """

    def _handle_legacy(self, instance_data):
        """Converts old instances to new format."""
        if not instance_data.get("members"):
            instance_data["members"] = [instance_data.get("uuid")]

        if instance_data.get("uuid"):
            # uuid not needed, replaced with unique instance_id
            api.stub().remove_instance(instance_data.get("uuid"))
            instance_data.pop("uuid")

        if not instance_data.get("task"):
            instance_data["task"] = self.create_context.get_current_task_name()

        if not instance_data.get("variant"):
            instance_data["variant"] = ""

        return instance_data

    def _clean_highlights(self, stub, item):
        return (
            item
            .replace(stub.PUBLISH_ICON, "")
            .replace(stub.LOADED_ICON, "")
        )

    def get_dynamic_data(
        self,
        project_name,
        folder_entity,
        task_entity,
        variant,
        host_name,
        instance=None,
        project_entity=None,
        product_type=None,
    ):
        if instance is not None:
            layer_name = instance.get("layer_name")
            if layer_name:
                return {"layer": layer_name}
        return {"layer": "{layer}"}

    def _delete_instances_groups(self, instances: list[pyblish.api.Instance]) -> None:
        """Delete group instance by only deleting the group layer.

        Args:
            instances (list): List of instances to delete group layers for.
        """
        stub = api.stub()
        group_ids: set[int] = set()
        for instance in instances:
            group_created_by_creator = instance.data.get("group_created_by_creator")
            if group_created_by_creator is None:
                # Legacy fallback where metadata stored whether the group existed.
                group_created_by_creator = not instance.data.get(
                    "is_existing_group", True
                )

            # Keep original user groups intact and only clean up groups created by this creator.
            if not group_created_by_creator:
                continue

            for member in instance.data.get("members", []):
                member_str = str(member)
                if member_str.isdigit():
                    group_ids.add(int(member_str))

        if not group_ids:
            return

        layers_by_id = {layer.id: layer for layer in stub.get_layers()}

        # Ungroup first to preserve member layers.
        for group_id in group_ids:
            layer = layers_by_id.get(group_id)
            if layer is not None and layer.group:
                stub.dissolve_layerset(str(group_id))
