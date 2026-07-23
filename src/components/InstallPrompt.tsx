import { useState, useEffect } from 'preact/hooks';

export function InstallPrompt() {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [showFallbackMessage, setShowFallbackMessage] = useState(false);

    useEffect(() => {
        const handleBeforeInstallPrompt = (e) => {
            // Prevent standard browser bar from taking over in Chrome
            e.preventDefault();
            // Save the event for browsers that support it
            setDeferredPrompt(e);
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        };
    }, []);

    const handleInstallClick = async () => {
        // If the browser supports the native prompt (Chrome, Edge, etc.)
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            console.log(`User choice: ${outcome}`);
            setDeferredPrompt(null);
        } else {
            // Fallback for browsers that do not support it (Firefox, Safari Desktop)
            setShowFallbackMessage(true);
        }
    };

    return (
        <div class="install-prompt-container">
            {/* The button is now ALWAYS rendered */}
            <button onClick={handleInstallClick} class="install-btn">
                App installieren
            </button>

            {/* This message only shows on browsers like Firefox when clicked */}
            {showFallbackMessage && (
                <p class="fallback-text" style={{ marginTop: '8px', fontSize: '0.9rem', color: '#555' }}>
                    Nutze das Browsermenü (z.B. Dreipunkt-Menü oder Teilen-Symbol) und wähle 
                    <strong> "Zum Startbildschirm hinzufügen"</strong> oder <strong>"Installieren"</strong>.
                </p>
            )}
        </div>
    );
}
