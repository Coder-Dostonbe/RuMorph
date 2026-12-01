; Zabon installer hooks (bundle.windows.nsis.installerHooks in tauri.conf.json).

; Windows keeps a cache of icons and goes on showing a shortcut's old icon after the app is
; updated with a new one. SHCNE_ASSOCCHANGED (0x08000000) tells Explorer to drop that cache.
!macro NSIS_HOOK_POSTINSTALL
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
