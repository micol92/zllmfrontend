sap.ui.define(
    ["sap/ui/core/UIComponent"],
    function (UIComponent) {
        "use strict";

        return UIComponent.extend("z-llmfrontend.Component", {
            metadata: {
                manifest: "json"
            },
            init: function () {
                UIComponent.prototype.init.apply(this, arguments);
                this.getModel("local").setData({
                    "isBusy":false,
                    "isDeleteable":false,
                    "isDownloadable":false,
                    "isTextAreaEnabled":true,
                    "userData":{
                        "email": "dummy.user@com",
                        "initials": "DU"
                    },
                    "chatHistory":[],
                    "conversationId": "",
                    "isNewConversation": true
                });
                this.getRouter().initialize();
            }
        });
    }
);