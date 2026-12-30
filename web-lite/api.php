<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$number = isset($_GET['number']) && is_string($_GET['number']) ? preg_replace('/\s+/', '', $_GET['number']) : '';
if ($number === '' || strlen($number) > 64) {
    echo json_encode(array('Error' => 100, 'ErrorDescription' => 'Укажите номер отправления'));
    exit;
}

function request($url, $ca)
{
    $curl = curl_init($url);
    curl_setopt_array($curl, array(
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 7,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_USERAGENT => 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
        CURLOPT_HTTPHEADER => array('Accept: application/json, text/plain, */*', 'Referer: https://evropochta.by/'),
    ));
    if ($ca) {
        curl_setopt($curl, CURLOPT_CAINFO, $ca);
    }
    $body = curl_exec($curl);
    return array($body, curl_getinfo($curl, CURLINFO_HTTP_CODE), curl_errno($curl));
}

$url = 'https://evropochta.by/mvc/application/ops/tracking/?number=' . rawurlencode($number);
list($body, $status, $error) = request($url, null);
if ($error === 60) {
    list($body, $status, $error) = request($url, __DIR__ . '/globalsign-r46.pem');
}

if ($body === false || $status !== 200) {
    http_response_code(502);
    echo '{}';
    exit;
}
echo $body;
