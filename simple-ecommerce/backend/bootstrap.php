<?php
declare(strict_types=1);

session_start();
header('Content-Type: application/json; charset=utf-8');

$config = include __DIR__ . '/config.php';

$mysqli = new mysqli(
    $config['host'],
    $config['username'],
    $config['password'],
    $config['database']
);

if ($mysqli->connect_errno) {
    http_response_code(500);
    echo json_encode([
        'message' => 'Gagal terhubung ke database: ' . $mysqli->connect_error
    ]);
    exit;
}

$mysqli->set_charset('utf8mb4');

function json_input(): array
{
    $raw = file_get_contents('php://input') ?: '';
    if ($raw === '') {
        return $_POST ?: [];
    }

    $data = json_decode($raw, true);
    if (json_last_error() === JSON_ERROR_NONE && is_array($data)) {
        return $data;
    }

    parse_str($raw, $parsed);
    return is_array($parsed) ? $parsed : [];
}

function respond(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

return $mysqli;
