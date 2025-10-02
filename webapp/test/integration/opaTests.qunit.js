sap.ui.require(
    [
        'sap/fe/test/JourneyRunner',
        'z-llmfrontend/test/integration/FirstJourney',
		'z-llmfrontend/test/integration/pages/ConversationMain'
    ],
    function(JourneyRunner, opaJourney, ConversationMain) {
        'use strict';
        var JourneyRunner = new JourneyRunner({
            // start index.html in web folder
            launchUrl: sap.ui.require.toUrl('z-llmfrontend') + '/index.html'
        });

       
        JourneyRunner.run(
            {
                pages: { 
					onTheConversationMain: ConversationMain
                }
            },
            opaJourney.run
        );
    }
);