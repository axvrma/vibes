class AppConfig {
  // Optional API endpoint for managed builds. Onboarding only shows user-saved addresses.
  static const String apiUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: '',
  );

  static String get baseUrl => apiUrl.replaceAll('/api', '');
}
