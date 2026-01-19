import * as faceapi from 'face-api.js';

export const loadModels = async () => {
    const MODEL_URL = '/models';
    await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        // faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL), // Not needed for frontend detection only
    ]);
};

export const detectFace = async (video: HTMLVideoElement) => {
    const detections = await faceapi
        .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks();
    return detections;
};

export const getFacePose = (landmarks: faceapi.FaceLandmarks68) => {
    const nose = landmarks.getNose();
    const jaw = landmarks.getJawOutline();

    const noseBottom = nose[6];
    const jawLeft = jaw[0];
    const jawRight = jaw[16];

    const distToLeft = Math.abs(noseBottom.x - jawLeft.x);
    const distToRight = Math.abs(noseBottom.x - jawRight.x);

    // Yaw: < 0 (Right), > 0 (Left)
    // Ratio ~1 is center.
    // If distToLeft is much larger than distToRight, user is looking Right.
    // If distToRight is much larger than distToLeft, user is looking Left.

    const ratio = distToLeft / (distToRight + 0.0001);

    let direction = 'CENTER';
    if (ratio > 2.0) direction = 'RIGHT'; // Looking to their right (camera left)
    else if (ratio < 0.5) direction = 'LEFT'; // Looking to their left (camera right)

    // More robust yaw calculation could be done, but this is a good heuristic
    return { direction, ratio };
};
