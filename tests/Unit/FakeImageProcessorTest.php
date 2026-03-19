<?php

use App\Services\FakeImageProcessor;

it('returns a path to a file that exists', function () {
    $source = tempnam(sys_get_temp_dir(), 'test_src_') . '.jpg';
    file_put_contents($source, 'fake image bytes');

    $processor = new FakeImageProcessor();
    $result = $processor->process($source, 'enhance');

    expect(file_exists($result))->toBeTrue();

    @unlink($source);
    @unlink($result);
});

it('result file contains the same content as the source', function () {
    $source = tempnam(sys_get_temp_dir(), 'test_src_') . '.jpg';
    $content = 'fake image bytes ' . uniqid();
    file_put_contents($source, $content);

    $processor = new FakeImageProcessor();
    $result = $processor->process($source, 'make_professional');

    expect(file_get_contents($result))->toBe($content);

    @unlink($source);
    @unlink($result);
});

it('preserves the file extension of the source', function () {
    $source = tempnam(sys_get_temp_dir(), 'test_src_') . '.png';
    file_put_contents($source, 'fake png bytes');

    $processor = new FakeImageProcessor();
    $result = $processor->process($source, 'enhance');

    expect(pathinfo($result, PATHINFO_EXTENSION))->toBe('png');

    @unlink($source);
    @unlink($result);
});

it('throws a RuntimeException when the source file does not exist', function () {
    $processor = new FakeImageProcessor();

    expect(fn () => $processor->process('/nonexistent/path/image.jpg', 'enhance'))
        ->toThrow(RuntimeException::class);
});
