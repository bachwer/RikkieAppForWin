export {};

declare global {
    interface Window {
        authAPI: {
            openFaceLogin: () => void;
            authSuccess: (payload: any) => void;
            checkPayload: () => Promise<{ received: boolean }>;
            getServerPort?: () => Promise<number>;
        };
    }
}