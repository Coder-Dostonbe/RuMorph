; KALIT installer hooks (bundle.windows.nsis.installerHooks in tauri.conf.json).

; The app was called "Zabon" before 2026-12. The installer keys its folder, shortcuts and
; uninstall entry by the product name, so the first KALIT install (or in-app update) would put
; KALIT next to the old Zabon instead of replacing it. Before installing, an old Zabon install of
; this user is removed with its own uninstaller, silently. The user's data stays: it lives under
; the app identifier (uz.tilsim.app), which did not change, and a silent uninstall keeps it.
!macro NSIS_HOOK_PREINSTALL
  ReadRegStr $R0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Zabon" "InstallLocation"
  ${If} $R0 != ""
    ; The value is stored in quotes.
    StrCpy $R1 $R0 1
    ${If} $R1 == '"'
      StrCpy $R0 $R0 "" 1
      StrCpy $R0 $R0 -1
    ${EndIf}
    ${If} ${FileExists} "$R0\uninstall.exe"
    ${AndIf} $R0 != $INSTDIR
      DetailPrint "Removing the old Zabon install: $R0"
      ; _?= runs the uninstaller in place, so ExecWait really waits for it.
      ExecWait '"$R0\uninstall.exe" /S _?=$R0'
      Delete "$R0\uninstall.exe"
      RMDir "$R0"
    ${ElseIf} $R0 != $INSTDIR
      ; The Zabon folder is already gone (removed by hand, or by a cleanup tool): only its entry in
      ; "Installed apps" and its Start menu shortcut are left, both pointing at nothing.
      DetailPrint "Removing the leftover Zabon entry"
      DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Zabon"
      Delete "$SMPROGRAMS\Zabon.lnk"
    ${EndIf}
  ${EndIf}
!macroend

; Windows keeps a cache of icons and goes on showing a shortcut's old icon after the app is
; updated with a new one. SHCNE_ASSOCCHANGED (0x08000000) tells Explorer to drop that cache.
!macro NSIS_HOOK_POSTINSTALL
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
