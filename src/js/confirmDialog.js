// src/js/confirmDialog.js
// Reemplazo estilizado del confirm() nativo del navegador.
// Uso:
//   const ok = await confirmDialog("¿Seguro que deseas eliminar esto?");
//   if (ok) { ... }
//
// También acepta un objeto de opciones:
//   const ok = await confirmDialog({
//     title: "Eliminar producto",
//     message: "Esta acción no se puede deshacer.",
//     confirmText: "Eliminar",
//     cancelText: "Cancelar",
//     danger: true,
//   });

let activeResolve = null;

function ensureStyles() {
  if (document.getElementById("tc-confirm-styles")) return;
  const style = document.createElement("style");
  style.id = "tc-confirm-styles";
  style.textContent = `
    @keyframes tcConfirmBackdropIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes tcConfirmBackdropOut { to { opacity: 0; } }
    @keyframes tcConfirmCardIn {
      from { transform: translateY(12px) scale(0.96); opacity: 0; }
      to   { transform: translateY(0) scale(1); opacity: 1; }
    }
    @keyframes tcConfirmCardOut {
      to { transform: translateY(8px) scale(0.96); opacity: 0; }
    }
    .tc-confirm-btn {
      flex: 1;
      border: none;
      border-radius: 12px;
      padding: 12px 16px;
      font-size: 14px;
      font-weight: 700;
      font-family: "Lato", sans-serif;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .tc-confirm-btn:active { transform: scale(0.97); }
    .tc-confirm-cancel {
      background: var(--elevated);
      color: var(--text-primary);
      border: 1px solid var(--border);
    }
    .tc-confirm-cancel:hover { background: var(--border); }
    .tc-confirm-accept {
      color: white;
    }
    .tc-confirm-accept:hover { filter: brightness(1.08); }
  `;
  document.head.appendChild(style);
}

/**
 * Muestra un modal de confirmación estilizado.
 * @param {string|object} opts
 * @returns {Promise<boolean>}
 */
export function confirmDialog(opts) {
  const options = typeof opts === "string" ? { message: opts } : opts || {};
  const {
    title = "Confirmar acción",
    message = "¿Estás seguro?",
    confirmText = "Confirmar",
    cancelText = "Cancelar",
    danger = false,
  } = options;

  ensureStyles();

  // Si ya hay un modal abierto, resuélvelo como cancelado antes de abrir otro.
  if (activeResolve) {
    activeResolve(false);
    activeResolve = null;
    document.getElementById("tc-confirm-backdrop")?.remove();
  }

  return new Promise((resolve) => {
    activeResolve = resolve;

    const backdrop = document.createElement("div");
    backdrop.id = "tc-confirm-backdrop";
    Object.assign(backdrop.style, {
      position: "fixed",
      inset: "0",
      background: "rgba(0, 0, 0, 0.55)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: "100000",
      padding: "20px",
      animation: "tcConfirmBackdropIn 0.18s ease forwards",
    });

    const card = document.createElement("div");
    Object.assign(card.style, {
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: "20px",
      padding: "28px",
      width: "100%",
      maxWidth: "360px",
      boxShadow:
        "0 25px 50px -12px rgba(0, 0, 0, 0.35), 0 10px 10px -5px rgba(0, 0, 0, 0.1)",
      animation: "tcConfirmCardIn 0.22s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
      fontFamily: "Lato, sans-serif",
    });

    const accentColor = danger ? "#ef4444" : "var(--accent)";
    const accentBg = danger ? "#ef4444" : "var(--accent)";

    card.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
        <div style="
          width:40px;height:40px;border-radius:12px;flex-shrink:0;
          display:flex;align-items:center;justify-content:center;
          background:${danger ? "rgba(239,68,68,0.12)" : "rgba(99,102,241,0.12)"};
          color:${accentColor};
        ">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M12 9v4M12 17v.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" opacity="0.4"/>
          </svg>
        </div>
        <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--text-primary);">${title}</h3>
      </div>
      <p style="margin:0 0 24px 0;font-size:14px;line-height:1.5;color:var(--text-secondary);">${message}</p>
      <div style="display:flex;gap:10px;">
        <button type="button" class="tc-confirm-btn tc-confirm-cancel" data-action="cancel">${cancelText}</button>
        <button type="button" class="tc-confirm-btn tc-confirm-accept" data-action="accept" style="background:${accentBg};">${confirmText}</button>
      </div>
    `;

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    const close = (result) => {
      backdrop.style.animation = "tcConfirmBackdropOut 0.15s ease forwards";
      card.style.animation = "tcConfirmCardOut 0.15s ease forwards";
      setTimeout(() => backdrop.remove(), 150);
      document.removeEventListener("keydown", onKeydown);
      activeResolve = null;
      resolve(result);
    };

    const onKeydown = (e) => {
      if (e.key === "Escape") close(false);
      if (e.key === "Enter") close(true);
    };
    document.addEventListener("keydown", onKeydown);

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close(false);
    });

    card.querySelector('[data-action="cancel"]').addEventListener("click", () => close(false));
    card.querySelector('[data-action="accept"]').addEventListener("click", () => close(true));

    card.querySelector('[data-action="accept"]').focus();
  });
}
