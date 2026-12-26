// react-native-image-crop-picker 0.51.1 assumes Android external directories
// always exist. Keep picker working when the OS returns null for either one.
const fs = require('node:fs');
const path = require('node:path');
const root = path.dirname(require.resolve('react-native-image-crop-picker/package.json'));
const java = path.join(root, 'android/src/main/java/com/reactnative/ivpusic/imagepicker');

function patch(file, edits) {
  const target = path.join(java, file);
  const original = fs.readFileSync(target, 'utf8');
  let source = original;
  for (const [before, after] of edits) {
    if (source.includes(after)) continue;
    if (source.split(before).length !== 2) {
      throw new Error('Review the Android picker storage workaround for ' + file);
    }
    source = source.replace(before, after);
  }
  if (source !== original) fs.writeFileSync(target, source);
}

patch('Compression.java', [
  ['context.getExternalFilesDir(Environment.DIRECTORY_PICTURES);', 'context.getCacheDir();'],
]);
patch('ImageCropPicker.java', [
  ['Uri.fromFile(activity.getExternalCacheDir()).getPath()', 'cachePathOrInternal(activity, activity.getExternalCacheDir())'],
  ['Uri.fromFile(activity.getExternalFilesDir(null)).getPath()', 'cachePathOrInternal(activity, activity.getExternalFilesDir(null))'],
  ['new File(context.getExternalCacheDir(), "/temp/"', 'new File(context.getCacheDir(), "temp/"'],
  ['private File createExternalStoragePrivateFile(', `private String cachePathOrInternal(Activity activity, File dir) {
        return (dir == null ? activity.getCacheDir() : dir).getAbsolutePath();
    }

    private File createExternalStoragePrivateFile(`],
]);
