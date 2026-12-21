    // client facing part of extension, creates WSRPC client (jsx cannot
    // do that)
    // consumes RPC calls from server (OpenPype) calls ./host/index.jsx and
    // returns values back (in json format)

    var logReturn = function(result){ log.warn('Result: ' + result);};

    var csInterface = new CSInterface();

    // Photoshop unloads a closed or icon-collapsed panel, which would
    // drop the websocket to AYON with it
    var persistentEvent = new CSEvent(
        "com.adobe.PhotoshopPersistent", "APPLICATION"
    );
    persistentEvent.extensionId = csInterface.getExtensionID();
    csInterface.dispatchEvent(persistentEvent);

    log.warn("script start");

    WSRPC.DEBUG = false;
    WSRPC.TRACE = false;

    function myCallBack(){
        log.warn("Triggered index.jsx");
    }
    // importing through manifest.xml isn't working because relative paths
    // possibly TODO
    jsx.evalFile('./host/index.jsx', myCallBack);

    function runEvalScript(script) {
        // because of asynchronous nature of functions in jsx
        // this waits for response
        return new Promise(function(resolve, reject){
            csInterface.evalScript(script, resolve);
        });
    }

    /** main entry point **/
    startUp("WEBSOCKET_URL");

    // get websocket server url from environment value
    async function startUp(url){
        log.warn("url", url);
        promis = runEvalScript("getEnv('" + url + "')");

        var res = await promis;
        // run rest only after resolved promise
        main(res);
    }

    function get_extension_version(){
        /** Returns version number from extension manifest.xml **/
        log.debug("get_extension_version")
        var path = csInterface.getSystemPath(SystemPath.EXTENSION);
        log.debug("extension path " + path);

        var result = window.cep.fs.readFile(path + "/CSXS/manifest.xml");
        var version = undefined;
        if(result.err === 0){
            if (window.DOMParser) {
                const parser = new DOMParser();
                const xmlDoc = parser.parseFromString(result.data.toString(), 'text/xml');
                const children = xmlDoc.children;

                for (let i = 0; i <= children.length; i++) {
                    if (children[i] && children[i].getAttribute('ExtensionBundleVersion')) {
                        version = children[i].getAttribute('ExtensionBundleVersion');
                    }
                }
            }
        }
        return version
    }

    function main(websocket_url){
      // creates connection to 'websocket_url', registers routes
      log.warn("websocket_url", websocket_url);
      var default_url = 'ws://localhost:8099/ws/';

      if  (websocket_url == ''){
           websocket_url = default_url;
      }
      log.warn("connecting to:", websocket_url);
      RPC = new WSRPC(websocket_url, 5000); // spin connection

      RPC.connect();

      log.warn("connected");

      function EscapeStringForJSX(str){
      // Replaces:
      //  \ with \\
      //  ' with \'
      //  " with \"
      // See: https://stackoverflow.com/a/3967927/5285364
          return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"');
      }

      RPC.addRoute('Photoshop.open', function (data) {
              log.warn('Server called client route "open":', data);
              var escapedPath = EscapeStringForJSX(data.path);
              return runEvalScript("fileOpen('" + escapedPath +"')")
                  .then(function(result){
                      log.warn("open: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.read', function (data) {
              log.warn('Server called client route "read":', data);
              return runEvalScript("getHeadline()")
                  .then(function(result){
                      log.warn("getHeadline: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.get_layers', function (data) {
              log.warn('Server called client route "get_layers":', data);
              return runEvalScript("getLayers()")
                  .then(function(result){
                      log.warn("getLayers: " + result);
                      return result;
                  });
      });
      RPC.addRoute('Photoshop.get_color_profile_name', function (data) {
              log.warn('Server called client route "get_color_profile_name":', data);
              return runEvalScript("getColorProfileName()")
                .then(function (result) {
                  log.warn("get_color_profile_name: " + result);
                  return result;
                });
      });
      RPC.addRoute('Photoshop.get_document_size', function (data) {
              log.warn('Server called client route "get_document_size":', data);
              return runEvalScript("JSON.stringify(getDocumentSize())")
                  .then(function(result){
                      log.warn("getDocumentSize: " + result);
                      return JSON.parse(result);
                  });
      });
      RPC.addRoute('Photoshop.get_document_settings', function (data) {
              log.warn('Server called client route "get_document_settings":', data);
              return runEvalScript("getDocumentSettings()")
                .then(function (result) {
                  log.warn("get_document_settings: " + result);
                  return result;
                });
      });
      RPC.addRoute('Photoshop.set_document_settings', function (data) {
              log.warn('Server called client route "set_document_settings":', data);
              var resolution = data.resolution !== undefined ? data.resolution : null;
              var mode = data.mode !== undefined ? "'" + data.mode + "'" : null;
              var bits = data.bits !== undefined ? "'" + data.bits + "'" : null;
              return runEvalScript("setDocumentSettings(" + resolution + ", " +
                                   mode + ", " + bits + ")")
                .then(function (result) {
                  log.warn("set_document_settings: " + result);
                  return result;
                });
      });

      RPC.addRoute('Photoshop.set_visible', function (data) {
              log.warn('Server called client route "set_visible":', data);
              return runEvalScript("setVisible(" + data.layer_id + ", " +
                                   data.visibility + ")")
                  .then(function(result){
                      log.warn("setVisible: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.set_layers_visibility', function (data) {
              log.warn('Server called client route "set_layers_visibility":', data);
              return runEvalScript("setLayersVisibility('" + data.visibility_map + "')")
                  .then(function(result){
                      log.warn("setLayersVisibility: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.get_active_document_name', function (data) {
              log.warn('Server called client route "get_active_document_name":',
                        data);
              return runEvalScript("getActiveDocumentName()")
                  .then(function(result){
                      log.warn("save: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.get_active_document_full_name', function (data) {
              log.warn('Server called client route ' +
                       '"get_active_document_full_name":', data);
              return runEvalScript("getActiveDocumentFullName()")
                  .then(function(result){
                      log.warn("save: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.get_documents', function (data) {
              log.warn('Server called client route "get_documents":', data);
              return runEvalScript("getDocuments()")
                  .then(function(result){
                      log.warn("get_documents: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.save', function (data) {
              log.warn('Server called client route "save":', data);

              return runEvalScript("save()")
                  .then(function(result){
                      log.warn("save: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.get_selected_layers', function (data) {
              log.warn('Server called client route "get_selected_layers":', data);

              return runEvalScript("getSelectedLayers()")
                  .then(function(result){
                      log.warn("get_selected_layers: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.get_layer_blend_mode', function (data) {
              log.warn('Server called client route "get_layer_blend_mode":', data);
              return runEvalScript("getLayerBlendMode(" + data.layer_id + ")")
                  .then(function(result){
                      log.warn("get_layer_blend_mode: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.create_group', function (data) {
              log.warn('Server called client route "create_group":', data);

              return runEvalScript("createGroup('" + data.name + "')")
                  .then(function(result){
                      log.warn("createGroup: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.group_selected_layers', function (data) {
              log.warn('Server called client route "group_selected_layers":',
                       data);

              return runEvalScript("groupSelectedLayers(null, "+
                                   "'" + data.name +"')")
                  .then(function(result){
                      log.warn("group_selected_layers: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.merge_all_layersets', function (data) {
            log.warn('Server called client route "merge_all_layersets":',
                    data);

            return runEvalScript("mergeAllLayerSets('" + data.parent_set + "')")
                .then(function(result){
                    log.warn("merge_all_layersets: " + result);
                    return result;
                });
      });

      RPC.addRoute('Photoshop.dissolve_layerset', function (data) {
            log.warn('Server called client route "dissolve_layerset":',
                    data);

            return runEvalScript("dissolveLayerSet('" + data.layerset_id + "')")
                .then(function(result){
                    log.warn("dissolve_layerset: " + result);
                    return result;
                });
      });

      RPC.addRoute('Photoshop.import_smart_object', function (data) {
              log.warn('Server called client "import_smart_object":', data);
              var escapedPath = EscapeStringForJSX(data.path);
              return runEvalScript("importSmartObject('" + escapedPath +"', " +
                                                      "'"+ data.name +"',"+
                                                      + data.as_reference +")")
                  .then(function(result){
                      log.warn("import_smart_object: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.replace_smart_object', function (data) {
              log.warn('Server called route "replace_smart_object":', data);
              var escapedPath = EscapeStringForJSX(data.path);
              return runEvalScript("replaceSmartObjects("+data.layer_id+"," +
                                                        "'" + escapedPath +"',"+
                                                        "'"+ data.name +"')")
                  .then(function(result){
                      log.warn("replaceSmartObjects: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.delete_layer', function (data) {
              log.warn('Server called route "delete_layer":', data);
              return runEvalScript("deleteLayer("+data.layer_id+")")
                  .then(function(result){
                      log.warn("delete_layer: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.rename_layer', function (data) {
        log.warn('Server called route "rename_layer":', data);
        return runEvalScript("renameLayer("+data.layer_id+", " +
                                          "'"+ data.name +"')")
            .then(function(result){
                log.warn("rename_layer: " + result);
                return result;
            });
});

      RPC.addRoute('Photoshop.select_layers', function (data) {
              log.warn('Server called client route "select_layers":', data);

              return runEvalScript("selectLayers('" + data.layers +"')")
                  .then(function(result){
                      log.warn("select_layers: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.is_saved', function (data) {
              log.warn('Server called client route "is_saved":', data);

              return runEvalScript("isSaved()")
                  .then(function(result){
                      log.warn("is_saved: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.saveAs', function (data) {
              log.warn('Server called client route "saveAsJPEG":', data);
              var escapedPath = EscapeStringForJSX(data.image_path);
              return runEvalScript("saveAs('" + escapedPath + "', " +
                                           "'" + data.ext + "', " +
                                           data.as_copy + ")")
                  .then(function(result){
                      log.warn("save: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.save_review_jpg', function (data) {
              log.warn('Server called client route "save_review_jpg":', data);
              var escapedPath = EscapeStringForJSX(data.image_path);
              return runEvalScript("saveReviewJpg('" + escapedPath + "', " +
                                   data.max_dimension + ")")
                  .then(function(result){
                      log.warn("save review jpg: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.create_document', function (data) {
              log.warn('Server called client route "create_document":', data);
              return runEvalScript("createDocument('" + data.name + "', " +
                                   data.width + ", " +
                                   data.height + ", " +
                                   data.resolution + ")")
                  .then(function(result){
                      log.warn("create_document: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.duplicate_document', function (data) {
              log.warn('Server called client route "duplicate_document":', data);
              return runEvalScript("duplicateDocument('" + data.newName + "')")
                  .then(function(result){
                      log.warn("duplicated: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.close_document', function (data) {
                log.warn('Server called client route "close_document":', data);
                return runEvalScript("closeDocument("+data.id+")")
                    .then(function(result){
                        log.warn("closed: " + result);
                        return result;
                    });
      });

      RPC.addRoute('Photoshop.revert_to_previous', function (data) {
            log.warn('Server called client route "revertToPrevious":', data);
            return runEvalScript("revertToPrevious()")
                .then(function(result){
                    log.warn("reverted: " + result);
                    return result;
                });
      });

      RPC.addRoute('Photoshop.imprint', function (data) {
              log.warn('Server called client route "imprint":', data);
              var escaped = data.payload.replace(/\n/g, "\\n");
              return runEvalScript("imprint('" + escaped + "')")
                  .then(function(result){
                      log.warn("imprint: " + result);
                      return result;
                  });
      });

      RPC.addRoute('Photoshop.get_extension_version', function (data) {
        log.warn('Server called client route "get_extension_version":', data);
        return get_extension_version();
      });

      RPC.addRoute('Photoshop.close', function (data) {
        log.warn('Server called client route "close":', data);
        return runEvalScript("close()");
      });

      RPC.addRoute('Photoshop.get_broken_smart_object_links', function (data) {
        log.warn('Server called client route "get_broken_smart_object_links":', data);
        return runEvalScript("getBrokenSmartObjectLinks()")
            .then(function (result) {
                log.warn("get_broken_smart_object_links: " + result);
                return result;
            });
      });

      RPC.addRoute('Photoshop.fix_broken_smart_object_links', function (data) {
        log.warn('Server called client route "fix_broken_smart_object_links":', data);
        return runEvalScript("fixBrokenSmartObjectLinks()")
            .then(function (result) {
                log.warn("fix_broken_smart_object_links: " + result);
                return result;
            });
      });

      RPC.addRoute('Photoshop.eval_code', function (data) {
        log.warn('Server called client route "eval_code":', data);
        return runEvalScript(data.code).then(function(result){
                      return result;
                  });
      });

      RPC.call('Photoshop.ping').then(function (data) {
          log.warn('Result for calling server route "ping": ', data);
          return runEvalScript("ping()")
                  .then(function(result){
                      log.warn("ping: " + result);
                      return result;
                  });

      }, function (error) {
          log.warn(error);
      });

      // Document was opened, created, switched, closed or saved
      function onDocumentsChanged(event) {
          RPC.call('Photoshop.documents_changed').then(null, function (error) {
              log.warn(error);
          });
      }
      csInterface.addEventListener("documentAfterActivate", onDocumentsChanged);
      csInterface.addEventListener("documentAfterDeactivate", onDocumentsChanged);
      csInterface.addEventListener("documentAfterSave", onDocumentsChanged);

    }

    log.warn("end script");
