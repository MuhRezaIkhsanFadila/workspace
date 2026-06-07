<?php
declare(strict_types=1);

/** @var mysqli $db */
$db = require __DIR__ . '/bootstrap.php';
$data = json_input();

$name = trim($data['name'] ?? '');
$email = strtolower(trim($data['email'] ?? ''));
$password = $data['password'] ?? '';
$confirm = $data['confirmPassword'] ?? '';

if ($name === '' || $email === '' || $password === '') {
    respond(['message' => 'Lengkapi semua kolom.'], 422);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(['message' => 'Format email tidak valid.'], 422);
}

if (strlen($password) < 8) {
    respond(['message' => 'Kata sandi minimal 8 karakter.'], 422);
}

if ($password !== $confirm) {
    respond(['message' => 'Konfirmasi kata sandi tidak cocok.'], 422);
}

$check = $db->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
$check->bind_param('s', $email);
$check->execute();
$check->store_result();

if ($check->num_rows > 0) {
    respond(['message' => 'Email sudah terdaftar.'], 409);
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$insert = $db->prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)');
$insert->bind_param('sss', $name, $email, $hash);

if (! $insert->execute()) {
    respond(['message' => 'Gagal menyimpan pengguna.'], 500);
}

$user = [
    'id' => $insert->insert_id,
    'name' => $name,
    'email' => $email
];

$_SESSION['user'] = $user;
respond(['user' => $user], 201);
