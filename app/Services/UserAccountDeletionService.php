<?php

namespace App\Services;

use App\Models\EventRegistration;
use App\Models\LibraryVisitRegistration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class UserAccountDeletionService
{
    public function __construct(
        protected NassLibraryService $nassLibraryService
    ) {}

    /**
     * Delete local personal data before deleting the upstream authentication account.
     *
     * Files are first moved to a private temporary location. If upstream deletion
     * fails, both database changes and file moves are rolled back.
     *
     * @param  array<string, mixed>  $user
     * @return array{success: bool, status: int, message: string, errors?: mixed}
     */
    public function delete(array $user, string $reauthenticatedToken, string $password): array
    {
        $email = $this->normalizeEmail($user['email'] ?? null);
        $userId = isset($user['id']) ? (string) $user['id'] : null;

        if (! $email || ! $userId) {
            return [
                'success' => false,
                'status' => 422,
                'message' => 'Your account profile is incomplete and could not be safely deleted.',
            ];
        }

        $visitRegistrations = LibraryVisitRegistration::query()
            ->whereRaw('LOWER(email) = ?', [$email], 'and')
            ->get();
        $stagedFiles = [];
        DB::beginTransaction();

        try {
            $stagedFiles = $this->stageFiles(
                $visitRegistrations->pluck('id_document_path')->filter()->all()
            );

            EventRegistration::query()
                ->where(function ($query) use ($email, $userId) {
                    $query->where('nass_user_id', $userId)
                        ->orWhereRaw('LOWER(email) = ?', [$email]);
                })
                ->delete();

            LibraryVisitRegistration::query()
                ->whereKey($visitRegistrations->modelKeys())
                ->delete();

            // The upstream provider owns the profile, reading list, and auth tokens.
            // Delete it only after all dependent local cleanup has succeeded.
            $upstream = $this->nassLibraryService->deleteAccount($reauthenticatedToken, [
                'password' => $password,
                'password_confirmation' => $password,
            ]);

            if (! ($upstream['success'] ?? false)) {
                throw new UpstreamAccountDeletionException($upstream);
            }

            DB::commit();
            $this->purgeStagedFiles($stagedFiles);

            Log::info('Account deletion completed', [
                'local_event_registrations_deleted' => true,
                'local_library_visit_registrations_deleted' => $visitRegistrations->count(),
            ]);

            return [
                'success' => true,
                'status' => 200,
                'message' => 'Your account and associated personal data were permanently deleted.',
            ];
        } catch (UpstreamAccountDeletionException $e) {
            DB::rollBack();
            $this->restoreStagedFiles($stagedFiles);

            return $e->response;
        } catch (Throwable $e) {
            DB::rollBack();
            $this->restoreStagedFiles($stagedFiles);

            Log::error('Local account deletion cleanup failed', [
                'exception' => $e::class,
            ]);

            return [
                'success' => false,
                'status' => 500,
                'message' => 'We could not safely complete account deletion. No account changes were made.',
            ];
        }
    }

    private function normalizeEmail(mixed $email): ?string
    {
        return is_string($email) && trim($email) !== ''
            ? strtolower(trim($email))
            : null;
    }

    /**
     * @param  array<int, string>  $paths
     * @return array<string, string>
     */
    private function stageFiles(array $paths): array
    {
        $publicDisk = Storage::disk('public');
        $privateDisk = Storage::disk('local');
        $directory = 'account-deletion-staging/'.Str::uuid();
        $staged = [];

        try {
            foreach (array_unique($paths) as $path) {
                if (! $publicDisk->exists($path)) {
                    continue;
                }

                $stagedPath = $directory.'/'.hash('sha256', $path);
                if (! $privateDisk->put($stagedPath, $publicDisk->get($path))) {
                    throw new RuntimeException('Unable to stage a personal-data file for deletion.');
                }
                if (! $publicDisk->delete($path)) {
                    $privateDisk->delete($stagedPath);
                    throw new RuntimeException('Unable to remove a staged personal-data file.');
                }
                $staged[$path] = $stagedPath;
            }
        } catch (Throwable $e) {
            $this->restoreStagedFiles($staged);
            throw $e;
        }

        return $staged;
    }

    /**
     * @param  array<string, string>  $stagedFiles
     */
    private function restoreStagedFiles(array $stagedFiles): void
    {
        $publicDisk = Storage::disk('public');
        $privateDisk = Storage::disk('local');

        foreach ($stagedFiles as $original => $staged) {
            if (! $privateDisk->exists($staged)) {
                continue;
            }

            if (! $publicDisk->put($original, $privateDisk->get($staged))) {
                Log::critical('Could not restore a staged account file after deletion rollback');

                continue;
            }

            $privateDisk->delete($staged);
        }
    }

    /**
     * @param  array<string, string>  $stagedFiles
     */
    private function purgeStagedFiles(array $stagedFiles): void
    {
        $privateDisk = Storage::disk('local');

        foreach ($stagedFiles as $staged) {
            if ($privateDisk->exists($staged) && ! $privateDisk->delete($staged)) {
                Log::critical('Could not purge a staged account file after deletion');
            }
        }
    }
}

class UpstreamAccountDeletionException extends RuntimeException
{
    /**
     * @param  array{success: bool, status?: int, message?: string, errors?: mixed}  $response
     */
    public function __construct(public array $response)
    {
        parent::__construct($response['message'] ?? 'Upstream account deletion failed.');
    }
}
