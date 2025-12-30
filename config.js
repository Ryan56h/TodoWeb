// Config cho frontend - tự động detect environment
(function () {
    // Nếu đang chạy trên localhost thì dùng localhost, ngược lại dùng URL production
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

    // Lấy base URL từ current location
    const baseUrl = isLocalhost
        ? 'http://localhost:3000'
        : `${window.location.protocol}//${window.location.host}`;

    window.APP_CONFIG = {
        API_BASE: baseUrl,
        API_AUTH: baseUrl + '/auth',
        API_INVITATIONS: baseUrl + '/api/invitations',
        API_TEAMS: baseUrl + '/api/teams',
        API_TASKS: baseUrl + '/api/tasks',
        isProduction: !isLocalhost
    };

    console.log('APP_CONFIG loaded:', window.APP_CONFIG);
})();
