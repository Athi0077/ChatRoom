const registerChatSocket = (io, socket) => {
  socket.on("send-message", ({ roomId, message, user }) => {
    const chatMessage = {
      id: Date.now().toString(),
      text: message,
      sender: user,
      timestamp: new Date(),
    };
    
    // Broadcast to everyone in the room EXCEPT the sender
    socket.to(roomId).emit("receive-message", chatMessage);
    
    // Or we could send it to everyone including sender if frontend expects it
    // io.to(roomId).emit("receive-message", chatMessage);
  });
};

module.exports = registerChatSocket;
