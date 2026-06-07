<?php
declare(strict_types=1);

/** @var mysqli $db */
$db = require __DIR__ . '/bootstrap.php';
$data = json_input();

$email = strtolower(trim($data['email'] ?? ''));
$password = $data['password'] ?? '';

if ($email === '' || $password === '') {
    respond(['message' => 'Email dan kata sandi wajib diisi.'], 422);
}

$statement = $db->prepare('SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1');
$statement->bind_param('s', $email);
$statement->execute();
$result = $statement->get_result();
$user = $result->fetch_assoc();

if (! $user || ! password_verify($password, $user['password_hash'])) {
    respond(['message' => 'Kredensial salah.'], 401);
}

unset($user['password_hash']);
$_SESSION['user'] = $user;
respond(['user' => $user]);
