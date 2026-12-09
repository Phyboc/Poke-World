' Duel of the Martial Forest - runs launch.cmd with no console window.
' The shortcut points here; launch.cmd does the work.
CreateObject("WScript.Shell").Run "cmd /c """ & CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName) & "\launch.cmd""", 0, False
