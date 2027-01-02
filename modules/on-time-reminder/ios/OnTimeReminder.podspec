# Nach der Vorlage von Expo für eigene Bausteine (expo-module-template-local 0.7.10).
Pod::Spec.new do |s|
  s.name           = 'OnTimeReminder'
  s.version        = '1.0.0'
  s.summary        = 'Die Erinnerung behält ihre Uhrzeit, auch in einer anderen Zeitzone.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.swift'
end
