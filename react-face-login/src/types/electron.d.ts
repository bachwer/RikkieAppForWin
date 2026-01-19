export {};

declare global {
    interface Window {
        authAPI: {
            openFaceLogin: () => void;
            checkPayload: () => Promise<{ received: boolean }>;
            sendAuthPayload?: (payload: any) => void;
            getServerPort?: () => Promise<number>;
            logout: () => Promise<{ ok: boolean }>;
        };
    }
}