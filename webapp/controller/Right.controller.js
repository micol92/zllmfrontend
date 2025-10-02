sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel"
], function (BaseController, JSONModel) {
    "use strict";
    return BaseController.extend("z-llmfrontend.controller.Right", {
        onInit: function () {
            this.oOwnerComponent = this.getOwnerComponent();
            this.oRouter = this.oOwnerComponent.getRouter();
            this.oRouter.getRoute("home").attachPatternMatched(this.onRouteMatched, this);
            this.getUserInfo();
        },
        // 컨트롤러 상단 등 공용 유틸로 추가
        generateConversationId: function () {
            const g = globalThis; // window/self 어느 환경이든 공통
            // 1) 최선: 최신 브라우저
            if (g.crypto?.randomUUID) {
                return g.crypto.randomUUID();
            }
            // 2) 차선: getRandomValues로 UUID v4 생성
            if (g.crypto?.getRandomValues) {
                const buf = new Uint8Array(16);
                g.crypto.getRandomValues(buf);
                buf[6] = (buf[6] & 0x0f) | 0x40; // version 4
                buf[8] = (buf[8] & 0x3f) | 0x80; // variant
                const h = [...buf].map(b => b.toString(16).padStart(2, "0")).join("");
                return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
            }
            // 3) 최후(암호학적 강도 X, 단지 유일성 용도)
            return `cid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        },
        onRouteMatched: function (e) {
            const args = e.getParameter("arguments") || {};
            const oLocalModel = this.getView().getModel("local");

            // 전역 self/window 대신 globalThis 사용 + 안전한 폴백
            const conversationId = args.conversationId;

            oLocalModel.setProperty("/conversationId", conversationId || this.generateConversationId());

            //  const conversationId = e.getParameter("arguments").conversationId;
            //  const oLocalModel = this.getView().getModel("local");
            //  oLocalModel.setProperty("/conversationId",conversationId || self.crypto.randomUUID());
            oLocalModel.setProperty("/isNewConversation", !conversationId);
            if (!!conversationId) {

                //conversationId is existing
                this.fnReadChatByConversationId(conversationId);
            } else {
                //conversationId is undefined
                oLocalModel.setProperty("/chatHistory", [])
            }
        },


        fnReadChatByConversationId: function (conversationId) {
            const oContext = this.getView().getModel().bindContext(`/Conversation(${conversationId})/to_messages`);
            oContext.requestObject()
                .then(e => this.getView().getModel("local").setProperty("/chatHistory", e.value))
                .catch(e => console.log(e))
                .finally(e => this.getView().byId("right-Page").scrollTo(10000,0))
        },
        getUserInfo: function () {
            if (sap?.ushell?.Container?.getUser) {
                const oUser = sap.ushell.Container.getUser();
                this.oOwnerComponent.getModel("local").setProperty("/userData", {
                    "initials": oUser.getInitials(),
                    "email": oUser.getEmail()
                });
            }

        },
        getIconByRole: function (sRole) {
            return sRole === "assistant" ? "sap-icon://da-2" : ""
        },
        getIconInitialsByRole: function (sRole) {
            const oUserData = this.getView().getModel("local").getProperty("/userData");
            return sRole === "assistant" ? "" : oUserData.initials
        },
        onSendMessage: function (e) {

            const userMessage = e.getParameter("value");
            if (!userMessage) return;

            const oInput = this.byId("right-Input"); // XML의 <Input id="right-Input">

            const oModel = this.getView().getModel();
            const oLocalModel = this.getView().getModel("local");
            const oActionContext = oModel.bindContext("/getChatRagResponse(...)");
            const conversationId = oLocalModel.getProperty("/conversationId");
            const message_time = new Date().toISOString();
            oActionContext.setParameter("conversationId", conversationId);
            oActionContext.setParameter("messageId", self.crypto.randomUUID());
            oActionContext.setParameter("message_time", message_time);
            oActionContext.setParameter("user_id", oLocalModel.getProperty("/userData/email"));
            oActionContext.setParameter("user_query", userMessage);

            //oLocalModel.setProperty("/isTextAreaEnabled", false);
            const aHistory = oLocalModel.getProperty("/chatHistory");
            aHistory.push({
                conversationId: conversationId,
                creation_time: message_time,
                role: "user",
                content: userMessage
            });
            oLocalModel.setProperty("/chatHistory", aHistory);
            //this.byId("right-List").setBusy(true);
            this.byId("right-OverflowToolbar").setBusy(true);
            oActionContext.invoke()
                .then(() => {
                    if (oLocalModel.getProperty("/isNewConversation")) {
                        this.oRouter.navTo("home", {
                            conversationId: conversationId
                        });
                    } else {
                        this.fnReadChatByConversationId(conversationId);
                    }
                })
                .catch(e => console.log(e))
                .finally(() => {
                    oModel.bindList("/Conversation").refresh();
                   // this.byId("right-List").setBusy(false);
                    this.byId("right-OverflowToolbar").setBusy(false);
                    // 2) 입력값 확실히 비우기 (모델 + 컨트롤 둘 다)
                    oLocalModel.setProperty("/message", "");
                    if (oInput) { oInput.setValue(""); }
                //    oLocalModel.setProperty("/isTextAreaEnabled", true);
                })
        },        
        onFeedInputPost: function (e) {

            const userMessage = e.getParameter("value");
            const oModel = this.getView().getModel();
            const oLocalModel = this.getView().getModel("local");
            const oActionContext = oModel.bindContext("/getChatRagResponse(...)");
            const conversationId = oLocalModel.getProperty("/conversationId");
            const message_time = new Date().toISOString();
            oActionContext.setParameter("conversationId", conversationId);
            oActionContext.setParameter("messageId", self.crypto.randomUUID());
            oActionContext.setParameter("message_time", message_time);
            oActionContext.setParameter("user_id", oLocalModel.getProperty("/userData/email"));
            oActionContext.setParameter("user_query", userMessage);

            oLocalModel.setProperty("/isTextAreaEnabled", false);
            const aHistory = oLocalModel.getProperty("/chatHistory");
            aHistory.push({
                conversationId: conversationId,
                creation_time: message_time,
                role: "user",
                content: userMessage
            });
            oLocalModel.setProperty("/chatHistory", aHistory);
            this.byId("right-List").setBusy(true);
            oActionContext.invoke()
                .then(() => {
                    if (oLocalModel.getProperty("/isNewConversation")) {
                        this.oRouter.navTo("home", {
                            conversationId: conversationId
                        });
                    } else {
                        this.fnReadChatByConversationId(conversationId);
                    }
                })
                .catch(e => console.log(e))
                .finally(() => {
                    oModel.bindList("/Conversation").refresh();
                    this.byId("right-List").setBusy(false);
                    oLocalModel.setProperty("/isTextAreaEnabled", true);
                })
        }
    });
});