type DeferredUpload = {
  extension: string;
  buildOption: string;
  uploadOption: string;
  lane: string;
}

const IOS_UPLOAD: DeferredUpload = {
  extension: 'ipa',
  buildOption: 'ipaPath',
  uploadOption: 'ipa',
  lane: 'upload_ipa',
};

export const DEFERRED_UPLOADS: Record<string, DeferredUpload> = {
  ios: IOS_UPLOAD,
  android: {
    extension: 'aab',
    buildOption: 'aabPath',
    uploadOption: 'aab',
    lane: 'upload_aab',
  },
};

const FIREBASE_UPLOADS: Record<string, DeferredUpload> = {
  ios: IOS_UPLOAD,
  android: {
    extension: 'apk',
    buildOption: 'apkPath',
    uploadOption: 'apk',
    lane: 'upload_apk',
  },
};

export const getDeferredUpload = (
  params: { distribute?: string; firebase?: boolean },
  platform: string,
): DeferredUpload | undefined => {
  if (params.distribute === 'store') {
    return DEFERRED_UPLOADS[platform];
  }

  if (params.distribute === 'firebase') {
    if (platform === 'android' && !params.firebase) {
      return undefined;
    }

    return FIREBASE_UPLOADS[platform];
  }

  return undefined;
};
