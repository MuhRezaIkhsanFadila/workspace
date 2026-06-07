<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

if (! isset($_SESSION['user'])) {
    respond(['message' => 'Belum masuk.'], 401);
}

respond(['user' => $_SESSION['user']]);
