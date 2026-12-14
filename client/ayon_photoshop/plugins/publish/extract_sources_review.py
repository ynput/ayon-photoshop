import os

from ayon_core.pipeline import publish
from ayon_core.pipeline.colorspace import get_remapped_colorspace_from_native
from ayon_photoshop import api as photoshop


class ExtractSourcesReview(
    publish.Extractor,
    publish.ColormanagedPyblishPluginMixin
):
    """
        Produce a flattened or sequence image files from all 'image' instances.

        These files are then used by global `ExtractReview` and
        `ExtractThumbnail` to create reviews with globally controllable
        configuration.

        If no 'image' instance is created, it produces flattened image from
        all visible layers.

        It can also create separate reviews per `image` instance if necessary.
        (toggle on an instance in Publisher UI).

        'review' family could be used in other steps as a reference, as it
        contains flattened image by default. (Eg. artist could load this
        review as a single item and see full image. In most cases 'image'
        product type is separated by layers to better usage in animation
        or comp.)
    """

    label = "Extract Sources for Review"
    hosts = ["photoshop"]
    families = ["review"]
    settings_category = "photoshop"
    order = publish.Extractor.order - 0.28

    # Extract Options
    make_image_sequence = None
    # Review sources are downscaled to this longest-side size before saving,
    # 'image' instances of a larger document get such a source instead of
    # their full-size image. ffmpeg cannot decode images above roughly 268
    # megapixels.
    max_dimension = 8192

    def process(self, instance):
        staging_dir = self.staging_dir(instance)
        self.log.info("Outputting image to {}".format(staging_dir))

        stub = photoshop.stub()
        native_colorspace = stub.get_color_profile_name()
        self.log.info(f"Document colorspace profile: {native_colorspace}")
        host_name = instance.context.data["hostName"]
        project_settings = instance.context.data["project_settings"]
        host_imageio_settings = project_settings["photoshop"]["imageio"]
        ayon_colorspace = get_remapped_colorspace_from_native(
            native_colorspace,
            host_name,
            host_imageio_settings,
        )
        self.log.debug(f"ayon_colorspace: {ayon_colorspace}")
        self.output_seq_filename = os.path.splitext(
            stub.get_active_document_name())[0] + ".%04d.jpg"

        layers = self._get_review_layers_for_instance(instance)
        self.log.info("Layers image instance found: {}".format(layers))

        additional_repre = {
            "name": "jpg",
            "ext": "jpg",
            "frameStart": instance.data["frameStart"],
            "frameEnd": instance.data["frameEnd"],
            "fps": instance.data["fps"],
            "stagingDir": staging_dir,
            "tags": ["review"],
        }
        product_base_type = instance.data.get("productBaseType")
        if not product_base_type:
            product_base_type = instance.data["productType"]
        if product_base_type == "image" and (
            not instance.data.get("representations")
            or not self._exceeds_max_dimension(stub)
        ):
            self._attach_review_tag(instance)
        elif self.make_image_sequence and len(layers) > 1:
            self.log.debug("Extract layers to image sequence.")
            img_list = self._save_sequence_images(staging_dir, layers)

            instance.data["frameEnd"] = (
                instance.data["frameStart"] + len(img_list) - 1)
            additional_repre["output_name"] = "mov"
            additional_repre["files"] = img_list

            # inject colorspace data
            self.set_representation_colorspace(
                additional_repre, instance.context,
                colorspace=ayon_colorspace
            )
            instance.data["representations"].append(additional_repre)

        else:
            self.log.debug("Extract layers to flatten image.")
            review_source_path = self._save_flatten_image(
                staging_dir,
                layers
            )
            additional_repre["files"] = os.path.basename(review_source_path)
            additional_repre["output_name"] = "jpg"
            # just intermediate repre to create a review from
            additional_repre["tags"].append("delete")
            # inject colorspace data
            self.set_representation_colorspace(
                additional_repre, instance.context,
                colorspace=ayon_colorspace
            )
            instance.data["representations"].append(additional_repre)

        instance.data["stagingDir"] = staging_dir

        self.log.info(f"Extracted {instance} to {staging_dir}")

    def _attach_review_tag(self, instance):
        """Searches for repre for which jpg review should be created.

        "jpg" representation is preferred.

        """
        jpg_source_repre = None
        representations = instance.data.get("representations") or []
        if not representations:
            # Without representations there is nothing to tag, so this
            # instance will publish no review. Extractors abort the publish
            # when they fail, so an empty list means the instance produced no
            # output at all - say so, otherwise the missing review is silent.
            self.log.warning(
                "Instance '%s' has no representations, no review will be "
                "published for it. Check that the image extraction produced "
                "output for the enabled formats.",
                instance.data.get("productName")
                or instance.data.get("name")
                or instance
            )
            return

        for repre in representations:
            if repre["name"] == "jpg":
                jpg_source_repre = repre
                repre.setdefault("tags", []).append("review")
                break

        if not jpg_source_repre:
            representations[0].setdefault("tags", []).append("review")

    def _exceeds_max_dimension(self, stub):
        """Whether the active document is larger than 'max_dimension'."""
        doc_size = stub.get_document_size() or {}
        longest_side = max(
            doc_size.get("width") or 0, doc_size.get("height") or 0
        )
        return longest_side > self.max_dimension

    def _get_review_layers_for_instance(self, instance):
        """Collect all layers from image instance(s)

        If `instance` is `image` it returns just layers out of it to create
        separate review per instance.

        If `instance` is (most likely) `review`, it collects all layers from
        published instances to create one review from all of them.

        Returns:
            (list) of PSItem
        """
        # creating review for existing 'image' instance
        product_base_type = instance.data.get("productBaseType")
        if not product_base_type:
            product_base_type = instance.data["productType"]

        layer = instance.data.get("layer")
        if product_base_type == "image" and layer:
            return [layer]

        return self._get_all_image_layers(instance.context)

    def _get_all_image_layers(self, context):
        # collect all layers from published image instances
        layers = []
        for instance in context:
            product_base_type = instance.data.get("productBaseType")
            if not product_base_type:
                product_base_type = instance.data["productType"]
            if product_base_type != "image":
                continue
            layer = instance.data.get("layer")
            if layer:
                layers.append(layer)
        layers.sort()
        return layers

    def _save_flatten_image(self, staging_dir, layers):
        """Creates flat image from 'layers' into 'staging_dir'.

        Returns:
            (str): path to new image
        """
        img_filename = self.output_seq_filename % 0
        output_image_path = os.path.join(staging_dir, img_filename)
        stub = photoshop.stub()

        self.log.info("Extracting {}".format(layers))
        if layers:
            all_layers = stub.get_layers()
            layer_ids = [layer.id for layer in layers]
            # Show all specified layers and their ancestors, hide all others
            with photoshop.isolated_layers_visibility(stub, layer_ids, all_layers):
                stub.save_review_jpg(output_image_path, self.max_dimension)
        else:
            # No layers specified - save full flattened document as-is
            stub.save_review_jpg(output_image_path, self.max_dimension)

        return output_image_path

    def _save_sequence_images(self, staging_dir, layers):
        """Creates separate images from 'layers' into 'staging_dir'.

        `layers` are actually groups matching instances.

        Used as source for multi frames .mov to review at once.
        Returns:
            (list): paths to new images
        """
        stub = photoshop.stub()
        all_layers = stub.get_layers()

        list_img_filename = []
        for i, layer in enumerate(layers):
            self.log.info("Extracting {}".format(layer))

            img_filename = self.output_seq_filename % i
            output_image_path = os.path.join(staging_dir, img_filename)
            list_img_filename.append(img_filename)

            # Show only the layer and its ancestors, hide all others
            with photoshop.isolated_layers_visibility(stub, layer.id, all_layers):
                stub.save_review_jpg(output_image_path, self.max_dimension)

        return list_img_filename
