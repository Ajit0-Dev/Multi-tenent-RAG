/**
 * Widget Loader Script
 * 
 * HOW TO USE:
 * Add this single line to your website's HTML (before </body>):
 * 
 * <script src="https://YOUR-DOMAIN.com/widget-loader.js" data-api-key="YOUR_API_KEY" async></script>
 * 
 * That's it! A chat bubble will appear automatically.
 */
(function () {
    const script = document.currentScript;
    const apiKey = script?.getAttribute('data-api-key');
    const groupId = script?.getAttribute('data-group-id');
    const position = script?.getAttribute('data-position') || 'right'; // 'right' or 'left'

    if (!apiKey) {
        console.error('[Widget] Missing data-api-key attribute.');
        return;
    }

    // Generate a session ID for this visitor (persists per browser session)
    let sessionId = sessionStorage.getItem('_rag_session_id');
    if (!sessionId) {
        sessionId = 'sess_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
        sessionStorage.setItem('_rag_session_id', sessionId);
    }

    const WIDGET_URL = script.src.replace('/widget-loader.js', '');
    let chatParams = `apiKey=${encodeURIComponent(apiKey)}&sessionId=${encodeURIComponent(sessionId)}`;
    if (groupId) chatParams += `&groupId=${encodeURIComponent(groupId)}`;
    const CHAT_URL = `${WIDGET_URL}/widget/chat?${chatParams}`;

    let isOpen = false;
    let iframe = null;
    let bubble = null;
    let container = null;
    let proactiveTimer = null;

    // Fetch config to get color and proactive trigger
    let primaryColor = '#3B82F6';
    let proactiveDelay = 30000; // default 30s

    fetch(`${WIDGET_URL}/api/external/widget-config`, {
        headers: { 'X-API-KEY': apiKey }
    })
        .then(r => r.json())
        .then(config => {
            if (config.color_scheme) primaryColor = config.color_scheme;
            if (config.proactive_trigger_seconds > 0) {
                proactiveDelay = config.proactive_trigger_seconds * 1000;
            }
            applyColor(primaryColor);
            startProactiveTimer();
        })
        .catch(() => {
            startProactiveTimer(); // still run with defaults
        });

    function applyColor(color) {
        if (bubble) bubble.style.background = color;
    }

    function startProactiveTimer() {
        if (proactiveDelay <= 0) return;
        proactiveTimer = setTimeout(() => {
            if (!isOpen) {
                openWidget();
            }
        }, proactiveDelay);
    }

    // ---- Build the floating bubble ----
    bubble = document.createElement('div');
    bubble.id = '_rag_bubble';
    bubble.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`;
    Object.assign(bubble.style, {
        position: 'fixed',
        bottom: '24px',
        [position === 'left' ? 'left' : 'right']: '24px',
        width: '56px',
        height: '56px',
        borderRadius: '50%',
        background: primaryColor,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        zIndex: '2147483647',
        boxShadow: '0 4px 20px rgba(0,0,0,0.25)',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        border: 'none',
    });
    bubble.onmouseover = () => { bubble.style.transform = 'scale(1.1)'; };
    bubble.onmouseout = () => { bubble.style.transform = 'scale(1)'; };
    bubble.onclick = toggleWidget;

    // ---- Build the iframe container ----
    container = document.createElement('div');
    container.id = '_rag_container';
    Object.assign(container.style, {
        position: 'fixed',
        bottom: '92px',
        [position === 'left' ? 'left' : 'right']: '24px',
        width: '370px',
        height: '560px',
        maxHeight: '80vh',
        borderRadius: '16px',
        boxShadow: '0 8px 40px rgba(0,0,0,0.2)',
        overflow: 'hidden',
        zIndex: '2147483646',
        display: 'none',
        transform: 'scale(0.95) translateY(10px)',
        opacity: '0',
        transition: 'transform 0.25s ease, opacity 0.25s ease',
        border: '1px solid rgba(0,0,0,0.08)',
    });

    iframe = document.createElement('iframe');
    iframe.src = CHAT_URL;
    iframe.allow = 'microphone';
    Object.assign(iframe.style, {
        width: '100%',
        height: '100%',
        border: 'none',
        display: 'block',
    });

    container.appendChild(iframe);
    document.body.appendChild(bubble);
    document.body.appendChild(container);

    function openWidget() {
        isOpen = true;
        container.style.display = 'block';
        clearTimeout(proactiveTimer);
        requestAnimationFrame(() => {
            container.style.transform = 'scale(1) translateY(0)';
            container.style.opacity = '1';
        });
        // Switch bubble to close icon
        bubble.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
    }

    function closeWidget() {
        isOpen = false;
        container.style.transform = 'scale(0.95) translateY(10px)';
        container.style.opacity = '0';
        setTimeout(() => { container.style.display = 'none'; }, 250);
        // Switch back to chat icon
        bubble.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`;
    }

    function toggleWidget() {
        if (isOpen) closeWidget(); else openWidget();
    }

    // Responsive: on mobile, use full screen
    function handleResize() {
        if (window.innerWidth < 480) {
            Object.assign(container.style, { width: '100%', height: '100%', bottom: '0', right: '0', left: '0', borderRadius: '0' });
        } else {
            Object.assign(container.style, { width: '370px', height: '560px', bottom: '92px', right: position === 'left' ? 'auto' : '24px', left: position === 'left' ? '24px' : 'auto', borderRadius: '16px' });
        }
    }

    window.addEventListener('resize', handleResize);
    handleResize();
})();
