<?php

namespace App\Console\Commands;

use App\Models\User;
use App\UserRole;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Database\MultipleRecordsFoundException;
use Illuminate\Support\Str;

class MakeAdmin extends Command
{
    protected $signature = 'users:make-admin {email? : Existing account email. Omit only when exactly one account exists.}';

    protected $description = 'Grant the Admin role to an existing account';

    public function handle(): int
    {
        $email = $this->argument('email');
        $query = User::query();

        if (is_string($email)) {
            $query->where('email', Str::lower(trim($email)));
        }

        try {
            $user = $query->sole();
        } catch (ModelNotFoundException|MultipleRecordsFoundException) {
            $this->error('Specify the email of one existing account.');

            return self::FAILURE;
        }

        $user->role = UserRole::Admin;
        $user->save();

        $this->info('Admin role saved.');

        return self::SUCCESS;
    }
}
