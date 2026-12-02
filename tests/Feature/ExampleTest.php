<?php

namespace Tests\Feature;

use Tests\TestCase;

class ExampleTest extends TestCase
{
    public function test_the_home_page_is_the_login_for_guests(): void
    {
        $this->assertSame(url('/'), route('login'));
        $this->get('/')->assertOk();
    }
}
