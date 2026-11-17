// --------------------------------------
// Entry point - receive WebSocket request
// 'message(request)' - return true == processed, false == not processed 
Netstat.prototype.message = function (request) {
  // Example of ALL request values and reply functions
  // actions=<<websocket 'example1' 'on'>>
  //     route, topic, options
  // Request values - strings
  const { route, topic, options } = request;

  // Request sender - JS object of requesting tiddler's fields
  //  (except 'text' - ie: skinny)
  const { sender } = request;

  // Rarely used - low-level client WebSocket instance
  // Socket connection to the client
  //  (Note: the WebSocket Server is at $tw.repl.wss)
  // See https://github.com/websockets/ws
  const { ws } = request;

  // --------------------------------------
  // Functions in request to reply to client
  //  can call multiple times

  // Reply functions taking a tiddler title
  const { openStory, closeStory, navToTitle, deleteTitles } = request;

  // Write to client's wiki given a JS object of tiddler fields
  //  can be a single or array of tiddlers
  // 'writeToWiki' adds or updates tiddler
  // 'addToWiki' Add tiddler to clients wiki
  //   will -NOT- update tiddler if it already exists
  const { writeToWiki, addToWiki } = request;
  
  // -------------------
  // Process request

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // No options - display applications
  if (!options || options === '(none)') {
    return true;
  }

