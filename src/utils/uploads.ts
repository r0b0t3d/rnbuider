export const DEFERRED_UPLOADS: Record<
  string,
  { extension: string; buildOption: string; uploadOption: string; lane: string }
> = {
  ios: {
    extension: 'ipa',
    buildOption: 'ipaPath',
    uploadOption: 'ipa',
    lane: 'upload_ipa',
  },
  android: {
    extension: 'aab',
    buildOption: 'aabPath',
    uploadOption: 'aab',
    lane: 'upload_aab',
  },
};
