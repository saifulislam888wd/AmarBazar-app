<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ConversationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->ensureAdmin($request);

        $conversations = Conversation::query()
            ->select(['_id', 'customer_id', 'title', 'last_message_at', 'created_at', 'updated_at'])
            ->get()
            ->sortByDesc(fn (Conversation $conversation) => $conversation->last_message_at?->getTimestamp() ?? 0);
        $customers = User::query()
            ->whereIn('id', $conversations->pluck('customer_id')->map(fn ($id) => (int) $id)->unique())
            ->get()
            ->keyBy(fn (User $customer) => (string) $customer->getKey());
        $conversations = $conversations
            ->map(fn (Conversation $conversation) => $this->present(
                $conversation,
                false,
                $customers->get((string) $conversation->customer_id),
            ))
            ->values();

        return response()->json($conversations);
    }

    public function mine(Request $request): JsonResponse
    {
        $this->ensureCustomer($request);
        $conversation = Conversation::query()
            ->where('customer_id', (int) $request->user()->getKey())
            ->first();

        return response()->json($conversation ? [$this->present($conversation)] : []);
    }

    public function store(Request $request): JsonResponse
    {
        $this->ensureCustomer($request);
        $customer = $request->user();
        $conversation = Conversation::query()->firstOrCreate(
            ['customer_id' => (int) $customer->getKey()],
            [
                'title' => trim((string) $customer->name).' support',
                'messages' => [],
            ],
        );

        return response()->json($this->present($conversation), $conversation->wasRecentlyCreated ? 201 : 200);
    }

    public function show(Request $request, string $conversation): JsonResponse
    {
        $validated = $request->validate([
            'since' => ['sometimes', 'date'],
        ]);
        if (isset($validated['since'])) {
            $summary = Conversation::query()
                ->where('_id', $conversation)
                ->select(['_id', 'customer_id', 'updated_at'])
                ->firstOrFail();
            $this->authorizeConversation($request, $summary);

            if ($summary->updated_at && \Illuminate\Support\Carbon::parse($validated['since'])->equalTo($summary->updated_at)) {
                return response()->json([
                    '_id' => (string) $summary->getKey(),
                    'updatedAt' => $summary->updated_at->toISOString(),
                    'unchanged' => true,
                ]);
            }
        }

        $conversation = $this->findConversation($conversation);
        $this->authorizeConversation($request, $conversation);

        return response()->json($this->present($conversation));
    }

    public function sendMessage(Request $request, string $conversation): JsonResponse
    {
        $validated = $request->validate([
            'content' => ['required', 'string', 'max:5000'],
        ]);
        $conversation = $this->findConversation($conversation);
        $this->authorizeConversation($request, $conversation);
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $messages = $conversation->messages ?? [];
        $messages[] = [
            '_id' => (string) Str::uuid(),
            'sender' => (string) $user->getKey(),
            'senderName' => (string) $user->name,
            'senderRole' => $user->role,
            'content' => trim($validated['content']),
            'createdAt' => now()->toIso8601String(),
            'readByAdmin' => $isAdmin,
            'readByCustomer' => ! $isAdmin,
        ];
        $conversation->messages = $messages;
        $conversation->last_message_at = now();
        $conversation->save();

        return response()->json($this->present($conversation->fresh()));
    }

    public function updateMessage(Request $request, string $conversation, int $messageIndex): JsonResponse
    {
        $validated = $request->validate([
            'content' => ['required', 'string', 'max:5000'],
        ]);
        $conversation = $this->findConversation($conversation);
        $this->authorizeConversation($request, $conversation);
        $messages = $conversation->messages ?? [];
        $this->ensureOwnMessage($request, $messages, $messageIndex);
        $messages[$messageIndex]['content'] = trim($validated['content']);
        $messages[$messageIndex]['editedAt'] = now()->toIso8601String();
        $conversation->messages = $messages;
        $conversation->save();

        return response()->json($this->present($conversation->fresh()));
    }

    public function deleteMessage(Request $request, string $conversation, int $messageIndex): JsonResponse
    {
        $conversation = $this->findConversation($conversation);
        $this->authorizeConversation($request, $conversation);
        $messages = $conversation->messages ?? [];
        $this->ensureOwnMessage($request, $messages, $messageIndex);
        array_splice($messages, $messageIndex, 1);
        $conversation->messages = $messages;
        $conversation->last_message_at = $this->latestMessageDate($messages);
        $conversation->save();

        return response()->json($this->present($conversation->fresh()));
    }

    public function forwardMessage(Request $request, string $conversation, int $messageIndex): JsonResponse
    {
        $this->ensureAdmin($request);
        $validated = $request->validate([
            'targetConversationId' => ['required', 'string', 'max:64'],
        ]);
        $source = $this->findConversation($conversation);
        $sourceMessages = $source->messages ?? [];

        if (! isset($sourceMessages[$messageIndex])) {
            throw ValidationException::withMessages(['message' => ['বার্তাটি পাওয়া যায়নি।']]);
        }

        $target = $this->findConversation($validated['targetConversationId']);
        $messages = $target->messages ?? [];
        $admin = $request->user();
        $messages[] = [
            '_id' => (string) Str::uuid(),
            'sender' => (string) $admin->getKey(),
            'senderName' => (string) $admin->name,
            'senderRole' => 'admin',
            'content' => (string) $sourceMessages[$messageIndex]['content'],
            'createdAt' => now()->toIso8601String(),
            'readByAdmin' => true,
            'readByCustomer' => false,
            'forwarded' => true,
        ];
        $target->messages = $messages;
        $target->last_message_at = now();
        $target->save();

        return response()->json($this->present($target->fresh()));
    }

    public function adminNotifications(): JsonResponse
    {
        return response()->json([
            'notifications' => $this->unreadNotifications('admin'),
        ]);
    }

    public function customerNotifications(Request $request): JsonResponse
    {
        $this->ensureCustomer($request);

        return response()->json([
            'notifications' => $this->unreadNotifications('customer', (int) $request->user()->getKey()),
        ]);
    }

    public function markAdminNotificationsRead(Request $request): JsonResponse
    {
        $this->ensureAdmin($request);

        return $this->markNotificationsRead($request->input('conversationId'), 'admin');
    }

    public function markCustomerNotificationsRead(Request $request): JsonResponse
    {
        $this->ensureCustomer($request);

        return $this->markNotificationsRead(
            $request->input('conversationId'),
            'customer',
            (int) $request->user()->getKey(),
        );
    }

    private function unreadNotifications(string $recipientRole, ?int $customerId = null): array
    {
        $readKey = $recipientRole === 'admin' ? 'readByAdmin' : 'readByCustomer';
        $senderRole = $recipientRole === 'admin' ? 'customer' : 'admin';
        $conversations = Conversation::query()
            ->when($customerId !== null, fn ($query) => $query->where('customer_id', $customerId))
            ->get();
        $notifications = [];

        foreach ($conversations as $conversation) {
            $customerName = $recipientRole === 'admin'
                ? (string) (User::query()->find($conversation->customer_id)?->name ?? 'Customer')
                : null;

            foreach ($conversation->messages ?? [] as $message) {
                if (($message['senderRole'] ?? null) !== $senderRole || ($message[$readKey] ?? false)) {
                    continue;
                }

                $notifications[] = [
                    '_id' => (string) ($message['_id'] ?? ''),
                    'conversationId' => (string) $conversation->getKey(),
                    ...($recipientRole === 'admin' ? ['customerName' => $customerName] : []),
                    'content' => (string) ($message['content'] ?? ''),
                    'createdAt' => $message['createdAt'] ?? null,
                ];
            }
        }

        usort($notifications, fn (array $left, array $right) => strcmp(
            (string) ($right['createdAt'] ?? ''),
            (string) ($left['createdAt'] ?? ''),
        ));

        return $notifications;
    }

    private function markNotificationsRead(mixed $conversationId, string $recipientRole, ?int $customerId = null): JsonResponse
    {
        $query = Conversation::query();
        if ($conversationId !== null) {
            $query->where('_id', (string) $conversationId);
        }
        if ($customerId !== null) {
            $query->where('customer_id', $customerId);
        }

        $readKey = $recipientRole === 'admin' ? 'readByAdmin' : 'readByCustomer';
        $senderRole = $recipientRole === 'admin' ? 'customer' : 'admin';
        foreach ($query->get() as $conversation) {
            $messages = $conversation->messages ?? [];
            $changed = false;
            foreach ($messages as &$message) {
                if (($message['senderRole'] ?? null) === $senderRole && ! ($message[$readKey] ?? false)) {
                    $message[$readKey] = true;
                    $changed = true;
                }
            }
            unset($message);

            if ($changed) {
                $conversation->messages = $messages;
                $conversation->save();
            }
        }

        return response()->json(['message' => 'Notifications marked as read.']);
    }

    private function ensureOwnMessage(Request $request, array $messages, int $messageIndex): void
    {
        if (! isset($messages[$messageIndex])) {
            throw ValidationException::withMessages(['message' => ['বার্তাটি পাওয়া যায়নি।']]);
        }

        if ((string) ($messages[$messageIndex]['sender'] ?? '') !== (string) $request->user()->getKey()) {
            abort(403, 'শুধু নিজের পাঠানো বার্তা পরিবর্তন করা যাবে।');
        }
    }

    private function findConversation(string $id): Conversation
    {
        return Conversation::query()->where('_id', $id)->firstOrFail();
    }

    private function authorizeConversation(Request $request, Conversation $conversation): void
    {
        $user = $request->user();
        abort_unless(
            $user->role === 'admin'
            || ($user->role === 'customer' && (int) $conversation->customer_id === (int) $user->getKey()),
            404,
        );
    }

    private function ensureAdmin(Request $request): void
    {
        abort_unless($request->user()?->role === 'admin', 403);
    }

    private function ensureCustomer(Request $request): void
    {
        abort_unless($request->user()?->role === 'customer', 403);
    }

    private function latestMessageDate(array $messages): ?string
    {
        if ($messages === []) {
            return null;
        }

        return collect($messages)
            ->pluck('createdAt')
            ->filter()
            ->sort()
            ->last();
    }

    private function present(
        Conversation $conversation,
        bool $includeMessages = true,
        ?User $customer = null,
    ): array
    {
        $customer ??= User::query()->find($conversation->customer_id);
        $messages = array_map(fn (array $message) => [
            ...$message,
            'sender' => (string) ($message['sender'] ?? ''),
            'senderName' => (string) ($message['senderName'] ?? ''),
            'senderRole' => (string) ($message['senderRole'] ?? ''),
            'content' => (string) ($message['content'] ?? ''),
        ], $includeMessages ? ($conversation->messages ?? []) : []);
        $latestMessage = $conversation->messages[array_key_last($conversation->messages ?? [])] ?? null;

        return [
            '_id' => (string) $conversation->getKey(),
            'title' => (string) ($conversation->title ?? ''),
            'customer_id' => (int) $conversation->customer_id,
            'customer' => $customer ? [
                'id' => $customer->getKey(),
                'name' => (string) $customer->name,
                'email' => (string) $customer->email,
            ] : null,
            'messages' => $messages,
            'lastMessage' => $latestMessage ? [
                'content' => (string) ($latestMessage['content'] ?? ''),
                'senderRole' => (string) ($latestMessage['senderRole'] ?? ''),
                'createdAt' => $latestMessage['createdAt'] ?? null,
            ] : null,
            'lastMessageAt' => $conversation->last_message_at?->toIso8601String(),
            'createdAt' => $conversation->created_at?->toIso8601String(),
            'updatedAt' => $conversation->updated_at?->toISOString(),
        ];
    }
}
