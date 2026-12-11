<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

function respond(string $message, bool $success, int $status = 200): never
{
    http_response_code($status);

    if (str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json')) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'success' => $success,
            'message' => $message
        ]);
        exit;
    }

    $title = $success ? 'Submission received' : 'Unable to submit';
    $color = $success ? '#176b45' : '#a12b2b';

    echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">';
    echo '<meta name="viewport" content="width=device-width, initial-scale=1">';
    echo '<title>' . $title . ' | SB Industries</title></head>';
    echo '<body style="font-family:Arial,sans-serif;background:#f3f5f7;padding:40px 20px;color:#102b46">';
    echo '<main style="max-width:560px;margin:60px auto;background:white;padding:36px;border-radius:12px">';
    echo '<h1>' . $title . '</h1>';
    echo '<p style="color:' . $color . '">' . htmlspecialchars($message, ENT_QUOTES, 'UTF-8') . '</p>';
    echo '<p><a href="index.html">Return to website</a></p>';
    echo '</main></body></html>';
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond('Please submit the form through our website.', false, 405);
}

require __DIR__ . '/vendor/autoload.php';

$configPath = dirname(__DIR__) . '/private/mail-config.php';
if (!is_file($configPath)) {
    $configPath = __DIR__ . '/private/mail-config.php';
}

if (!is_file($configPath)) {
    error_log('SB Industries: SMTP configuration file is missing.');
    respond('Our enquiry service is temporarily unavailable. Please contact us directly.', false, 500);
}

$config = require $configPath;

$name = trim((string)($_POST['name'] ?? ''));
$company = trim((string)($_POST['company'] ?? ''));
$email = trim((string)($_POST['email'] ?? ''));
$phone = trim((string)($_POST['phone'] ?? ''));
$message = trim((string)($_POST['message'] ?? ''));

if ($name === '' || $email === '' || $phone === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond('Please enter your name, a valid email address, and phone number.', false, 422);
}

$isQuote = isset($_POST['product']);
$details = [
    'Enquiry type' => $isQuote ? 'Quote Request' : 'Contact Enquiry',
    'Name' => $name,
    'Company' => $company,
    'Email' => $email,
    'Phone' => $phone,
];

if ($isQuote) {
    $quoteFields = [
        'Country / Location' => 'country',
        'Product' => 'product',
        'Material' => 'material',
        'Quantity' => 'quantity',
        'Unit' => 'unit',
        'Timeline' => 'timeline',
        'Order type' => 'orderType',
        'Dimensions / Specifications' => 'dimensions',
        'Application / Intended Use' => 'application',
        'Additional Message' => 'message',
    ];

    foreach ($quoteFields as $label => $field) {
        $details[$label] = trim((string)($_POST[$field] ?? ''));
    }

    if ($details['Product'] === '' || !ctype_digit($details['Quantity']) || (int)$details['Quantity'] < 1) {
        respond('Please select a product and enter a valid quantity.', false, 422);
    }
} else {
    $details['Enquiry type'] = 'Contact: ' . trim((string)($_POST['subject'] ?? 'General Enquiry'));
    $details['Message'] = $message;

    if ($message === '') {
        respond('Please enter your message.', false, 422);
    }
}

$mail = new PHPMailer(true);

try {
    $mail->isSMTP();
    $mail->Host = $config['host'];
    $mail->SMTPAuth = true;
    $mail->Username = $config['username'];
    $mail->Password = $config['password'];
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
    $mail->Port = (int)$config['port'];
    $mail->CharSet = 'UTF-8';

    $mail->setFrom($config['from_email'], $config['from_name']);
    $mail->addAddress($config['to_email']);
    $mail->addReplyTo($email, $name);

    $mail->isHTML(true);
    $mail->Subject = $isQuote
        ? 'New Quote Request - SB Industries'
        : 'New Website Enquiry - SB Industries';

    $html = '<h2>New website submission</h2><table cellpadding="8" cellspacing="0" border="1" style="border-collapse:collapse">';

    foreach ($details as $label => $value) {
        $html .= '<tr><th align="left">' . htmlspecialchars($label, ENT_QUOTES, 'UTF-8') . '</th><td>'
            . nl2br(htmlspecialchars($value, ENT_QUOTES, 'UTF-8')) . '</td></tr>';
    }

    $html .= '</table>';
    $mail->Body = $html;
    $mail->AltBody = implode("\n", array_map(
        fn($label, $value) => $label . ': ' . $value,
        array_keys($details),
        array_values($details)
    ));

    if ($isQuote && isset($_FILES['attachment']) && $_FILES['attachment']['error'] !== UPLOAD_ERR_NO_FILE) {
        $file = $_FILES['attachment'];
        $allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'dwg', 'dxf', 'step', 'stp'];
        $maxFileSize = 10 * 1024 * 1024;

        if ($file['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) {
            respond('The attachment could not be uploaded. Please try again.', false, 422);
        }

        $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

        if (!in_array($extension, $allowedExtensions, true) || $file['size'] > $maxFileSize) {
            respond('Please upload a supported file no larger than 10 MB.', false, 422);
        }

        $safeName = preg_replace('/[^A-Za-z0-9._-]/', '_', basename($file['name']));
        $mail->addAttachment($file['tmp_name'], $safeName);
    }

    $mail->send();
    respond('Thank you. Your submission has been sent to our team.', true);

} catch (Throwable $error) {
    error_log('SB Industries mail error: ' . $error->getMessage());
    respond('We could not send your submission right now. Please try again later or contact us directly.', false, 500);
}
