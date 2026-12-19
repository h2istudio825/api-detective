// Runs when DevTools opens. Registers our custom tab.
chrome.devtools.panels.create('WL Network', '', 'panel.html')