/**
 * FonPlay Bridge v1.0
 * Ponte padrão entre o app FonPlay (TikTok Live) e qualquer minigame HTML5.
 */
(function (global) {
  const listeners = {
    like: [],
    gift: [],
    comment: [],
    follow: [],
    reset: []
  };

  function emit(event, payload) {
    if (!listeners[event]) return;
    listeners[event].forEach((fn) => {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[FonPlayBridge] Erro no listener "${event}":`, err);
      }
    });
  }

  // Escuta eventos enviados pelo app pai (FonPlay) via iframe postMessage
  window.addEventListener("message", (e) => {
    const msg = e.data;
    if (!msg || msg.source !== "fonplay-host") return;

    switch (msg.type) {
      case "like":
        emit("like", { user: msg.user || "Viewer", count: Number(msg.count) || 1 });
        break;
      case "gift":
        emit("gift", {
          user: msg.user || "Viewer",
          name: msg.name || "Presente",
          value: Number(msg.value) || 1
        });
        break;
      case "comment":
        emit("comment", { user: msg.user || "Viewer", text: String(msg.text || "") });
        break;
      case "follow":
        emit("follow", { user: msg.user || "Viewer" });
        break;
      case "reset":
        emit("reset", {});
        break;
    }
  });

  function sendToHost(type, payload) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ source: "fonplay-game", type, ...payload }, "*");
    }
  }

  global.FonPlayBridge = {
    onLike(cb) { listeners.like.push(cb); },
    onGift(cb) { listeners.gift.push(cb); },
    onComment(cb) { listeners.comment.push(cb); },
    onFollow(cb) { listeners.follow.push(cb); },
    onReset(cb) { listeners.reset.push(cb); },

    // O minigame usa isso para avisar o FonPlay sobre placar e status
    updateRanking(rankingArray) {
      sendToHost("ranking", { ranking: rankingArray });
    },
    notifyReady(gameId) {
      sendToHost("ready", { gameId });
    },
    requestClose() {
      sendToHost("close", {});
    },

    // Utilitário para testar no celular sem abrir live
    simulate: {
      like: (count = 5, user = "Teste") => emit("like", { user, count }),
      gift: (name = "Rosa", value = 10, user = "Teste") => emit("gift", { user, name, value }),
      comment: (text = "A", user = "Teste") => emit("comment", { user, text }),
      reset: () => emit("reset", {})
    }
  };
})(window);
