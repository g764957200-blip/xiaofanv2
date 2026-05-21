/** Minimal globals for WeChat miniprogram (typecheck only). */
declare function App(options: { onLaunch?(): void }): void;
declare function Page(options: Record<string, unknown>): void;

declare const wx: {
  showToast(options: {
    title: string;
    icon?: string;
    duration?: number;
  }): void;
  showModal(options: {
    title: string;
    content: string;
    showCancel?: boolean;
    confirmText?: string;
  }): void;
  getStorageSync(key: string): unknown;
  setStorageSync(key: string, data: unknown): void;
  removeStorageSync(key: string): void;
  showLoading(options: { title: string; mask?: boolean }): void;
  hideLoading(): void;
  navigateTo(options: { url: string }): void;
  navigateBack(options?: { fail?(): void }): void;
  redirectTo(options: { url: string }): void;
  chooseMedia(options: {
    count: number;
    mediaType: string[];
    sourceType: string[];
    success?(res: { tempFiles: { tempFilePath: string }[] }): void;
  }): void;
};
