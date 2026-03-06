import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../../services/base_api.dart';
import '../../services/employee_data_service.dart';
import '../../services/employee_service.dart';
import '../../services/notification_service.dart';

class EmployeeChatPage extends StatefulWidget {
  const EmployeeChatPage({super.key});

  @override
  State<EmployeeChatPage> createState() => _EmployeeChatPageState();
}

class _EmployeeChatPageState extends State<EmployeeChatPage> {
  List<dynamic> _conversations = [];
  bool _loading = true;
  String? _error;
  int _unreadCount = 0;
  Timer? _pollTimer;

  String? _avatarUrl(dynamic userId) {
    if (userId == null) return null;
    try {
      final id = int.tryParse('$userId');
      if (id == null) return null;
      return '${BaseApi.baseUrl}/employee/avatar/$id';
    } catch (_) {
      return null;
    }
  }

  @override
  void initState() {
    super.initState();
    _loadConversations();
    _loadUnreadCount();
    _startPolling();
  }

  void _startPolling() {
    _pollTimer?.cancel();
    _pollTimer = Timer.periodic(const Duration(seconds: 8), (_) {
      if (!mounted) return;
      _loadConversations();
      _loadUnreadCount();
    });
  }

  Future<void> _loadConversations() async {
    try {
      final token = await EmployeeService.getToken();
      if (token == null) {
        setState(() {
          _error = 'Chưa đăng nhập';
          _loading = false;
        });
        return;
      }

      final response = await BaseApi.get('/chat/conversations', token: token);
      print('💬 [Chat] Conversations response: $response');
      
      if (response['error'] != null) {
        setState(() {
          _error = response['error'];
          _loading = false;
        });
        return;
      }
      
      if (response['success'] == true) {
        final data = response['data'];
        setState(() {
          _conversations = data != null ? List<dynamic>.from(data) : [];
          _loading = false;
          _error = null;
        });
      } else {
        setState(() {
          _error = response['message'] ?? 'Không thể tải danh sách chat';
          _loading = false;
        });
      }
    } catch (e) {
      print('❌ [Chat] Error loading conversations: $e');
      setState(() {
        _error = 'Lỗi: $e';
        _loading = false;
      });
    }
  }

  Future<void> _loadUnreadCount() async {
    try {
      final token = await EmployeeService.getToken();
      if (token == null) return;

      final response = await BaseApi.get('/chat/unread-count', token: token);
      
      if (response['success'] == true && response['data'] != null) {
        final countRaw = response['data']['unread_count'];
        setState(() {
          _unreadCount = int.tryParse('$countRaw') ?? 0;
        });
      }
    } catch (e) {
      // Ignore error
    }
  }

  String _formatTime(String? dateTime) {
    if (dateTime == null) return '';
    try {
      final dt = DateTime.parse(dateTime);
      final now = DateTime.now();
      final diff = now.difference(dt);

      if (diff.inDays == 0) {
        if (diff.inMinutes < 1) return 'Vừa xong';
        if (diff.inHours < 1) return '${diff.inMinutes} phút';
        return '${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
      } else if (diff.inDays == 1) {
        return 'Hôm qua';
      } else if (diff.inDays < 7) {
        return '${diff.inDays} ngày trước';
      } else {
        return '${dt.day}/${dt.month}/${dt.year}';
      }
    } catch (e) {
      return '';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Chat nội bộ'),
        backgroundColor: Colors.indigo.shade600,
        elevation: 0,
        actions: [
          // Nút chat phòng ban
          IconButton(
            icon: const Icon(Icons.group),
            tooltip: 'Chat phòng ban',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => const ChatDepartmentsPage()),
              ).then((_) {
                _loadConversations();
                _loadUnreadCount();
              });
            },
          ),
          // Nút chat mới
          IconButton(
            icon: Stack(
              children: [
                const Icon(Icons.add_comment),
                if (_unreadCount > 0)
                  Positioned(
                    right: 0,
                    top: 0,
                    child: Container(
                      padding: const EdgeInsets.all(4),
                      decoration: const BoxDecoration(
                        color: Colors.red,
                        shape: BoxShape.circle,
                      ),
                      constraints: const BoxConstraints(
                        minWidth: 16,
                        minHeight: 16,
                      ),
                      child: Text(
                        _unreadCount > 9 ? '9+' : '$_unreadCount',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                        ),
                        textAlign: TextAlign.center,
                      ),
                    ),
                  ),
              ],
            ),
            tooltip: 'Chat mới',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => const ChatUsersPage()),
              ).then((_) {
                _loadConversations();
                _loadUnreadCount();
              });
            },
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.error_outline, size: 64, color: Colors.red.shade300),
                      const SizedBox(height: 16),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 32),
                        child: Text(
                          _error!,
                          textAlign: TextAlign.center,
                          style: TextStyle(color: Colors.grey.shade700),
                        ),
                      ),
                      const SizedBox(height: 16),
                      ElevatedButton.icon(
                        onPressed: () {
                          setState(() {
                            _loading = true;
                            _error = null;
                          });
                          _loadConversations();
                        },
                        icon: const Icon(Icons.refresh),
                        label: const Text('Thử lại'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.indigo.shade600,
                          foregroundColor: Colors.white,
                        ),
                      ),
                    ],
                  ),
                )
              : _conversations.isEmpty
                  ? Center(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.chat_bubble_outline, size: 80, color: Colors.grey.shade400),
                          const SizedBox(height: 24),
                          Text(
                            'Chưa có cuộc trò chuyện nào',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w500,
                              color: Colors.grey.shade700,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            'Bắt đầu chat với đồng nghiệp hoặc phòng ban',
                            textAlign: TextAlign.center,
                            style: TextStyle(color: Colors.grey.shade600),
                          ),
                          const SizedBox(height: 32),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              ElevatedButton.icon(
                                onPressed: () async {
                                  await Navigator.push(
                                    context,
                                    MaterialPageRoute(builder: (context) => const ChatUsersPage()),
                                  );
                                  _loadConversations();
                                  _loadUnreadCount();
                                },
                                icon: const Icon(Icons.person_add),
                                label: const Text('Chat cá nhân'),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: Colors.indigo.shade600,
                                  foregroundColor: Colors.white,
                                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                                ),
                              ),
                              const SizedBox(width: 12),
                              ElevatedButton.icon(
                                onPressed: () async {
                                  await Navigator.push(
                                    context,
                                    MaterialPageRoute(builder: (context) => const ChatDepartmentsPage()),
                                  );
                                  _loadConversations();
                                  _loadUnreadCount();
                                },
                                icon: const Icon(Icons.group),
                                label: const Text('Chat phòng ban'),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: Colors.green.shade600,
                                  foregroundColor: Colors.white,
                                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    )
                  : RefreshIndicator(
                      onRefresh: () async {
                        await _loadConversations();
                        await _loadUnreadCount();
                      },
                      child: ListView.builder(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        itemCount: _conversations.length,
                        itemBuilder: (context, index) {
                          final conv = _conversations[index];
                          final unreadCount = int.tryParse('${conv['unread_count'] ?? 0}') ?? 0;
                          final isGroup = conv['type'] == 'GROUP';
                          final displayName = conv['display_name'] ?? 'Người dùng';
                          final lastMessage = conv['last_message'] ?? '';
                          
                          return InkWell(
                            onTap: () {
                              if (isGroup) {
                                Navigator.push(
                                  context,
                                  MaterialPageRoute(
                                    builder: (context) => ChatDetailPage(
                                      conversationId: conv['conversation_id'],
                                      otherUserId: null,
                                      displayName: displayName,
                                      isGroup: true,
                                    ),
                                  ),
                                ).then((_) {
                                  _loadConversations();
                                  _loadUnreadCount();
                                });
                              } else {
                                Navigator.push(
                                  context,
                                  MaterialPageRoute(
                                    builder: (context) => ChatDetailPage(
                                      conversationId: conv['conversation_id'],
                                      otherUserId: conv['other_user_id'],
                                      displayName: displayName,
                                      isGroup: false,
                                    ),
                                  ),
                                ).then((_) {
                                  _loadConversations();
                                  _loadUnreadCount();
                                });
                              }
                            },
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                border: Border(
                                  bottom: BorderSide(color: Colors.grey.shade200, width: 0.5),
                                ),
                              ),
                              child: Row(
                                children: [
                                  // Avatar
                                  Stack(
                                    children: [
                                      CircleAvatar(
                                        radius: 28,
                                        backgroundColor: isGroup 
                                            ? Colors.green.shade100 
                                            : Colors.indigo.shade100,
                                        backgroundImage: !isGroup
                                            ? (_avatarUrl(conv['other_user_id']) != null
                                                ? NetworkImage(_avatarUrl(conv['other_user_id'])!)
                                                : null)
                                            : null,
                                        child: isGroup
                                            ? Icon(Icons.group, color: Colors.green.shade700, size: 28)
                                            : (_avatarUrl(conv['other_user_id']) == null
                                                ? Text(
                                                    displayName[0].toUpperCase(),
                                                    style: TextStyle(
                                                      color: Colors.indigo.shade700,
                                                      fontWeight: FontWeight.bold,
                                                      fontSize: 20,
                                                    ),
                                                  )
                                                : null),
                                      ),
                                      if (unreadCount > 0)
                                        Positioned(
                                          right: 0,
                                          bottom: 0,
                                          child: Container(
                                            padding: const EdgeInsets.all(4),
                                            decoration: const BoxDecoration(
                                              color: Colors.red,
                                              shape: BoxShape.circle,
                                            ),
                                            constraints: const BoxConstraints(
                                              minWidth: 18,
                                              minHeight: 18,
                                            ),
                                            child: Text(
                                              unreadCount > 9 ? '9+' : '$unreadCount',
                                              style: const TextStyle(
                                                color: Colors.white,
                                                fontSize: 10,
                                                fontWeight: FontWeight.bold,
                                              ),
                                              textAlign: TextAlign.center,
                                            ),
                                          ),
                                        ),
                                    ],
                                  ),
                                  const SizedBox(width: 16),
                                  // Content
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            Expanded(
                                              child: Text(
                                                displayName,
                                                style: TextStyle(
                                                  fontSize: 16,
                                                  fontWeight: unreadCount > 0 
                                                      ? FontWeight.bold 
                                                      : FontWeight.w500,
                                                  color: Colors.black87,
                                                ),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                              ),
                                            ),
                                            Text(
                                              _formatTime(conv['last_message_at']),
                                              style: TextStyle(
                                                fontSize: 12,
                                                color: unreadCount > 0 
                                                    ? Colors.indigo.shade600 
                                                    : Colors.grey.shade600,
                                                fontWeight: unreadCount > 0 
                                                    ? FontWeight.w600 
                                                    : FontWeight.normal,
                                              ),
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          lastMessage.isEmpty ? 'Chưa có tin nhắn' : lastMessage,
                                          style: TextStyle(
                                            fontSize: 14,
                                            color: unreadCount > 0 
                                                ? Colors.black87 
                                                : Colors.grey.shade600,
                                          ),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
    );
  }
}

// Trang chọn người để chat
class ChatUsersPage extends StatefulWidget {
  const ChatUsersPage({super.key});

  @override
  State<ChatUsersPage> createState() => _ChatUsersPageState();
}

class _ChatUsersPageState extends State<ChatUsersPage> {
  List<dynamic> _users = [];
  bool _loading = true;
  String? _error;
  String _searchQuery = '';

  @override
  void initState() {
    super.initState();
    _loadUsers();
  }

  Future<void> _loadUsers() async {
    try {
      final token = await EmployeeService.getToken();
      if (token == null) {
        setState(() {
          _error = 'Chưa đăng nhập';
          _loading = false;
        });
        return;
      }

      final response = await BaseApi.get('/chat/users', token: token);
      print('💬 [Chat] Users response: $response');
      
      if (response['error'] != null) {
        setState(() {
          _error = response['error'];
          _loading = false;
        });
        return;
      }
      
      if (response['success'] == true) {
        final data = response['data'];
        setState(() {
          _users = data != null ? List<dynamic>.from(data) : [];
          _loading = false;
          _error = null;
        });
      } else {
        setState(() {
          _error = response['message'] ?? 'Không thể tải danh sách nhân viên';
          _loading = false;
        });
      }
    } catch (e) {
      print('❌ [Chat] Error loading users: $e');
      setState(() {
        _error = 'Lỗi: $e';
        _loading = false;
      });
    }
  }

  List<dynamic> get _filteredUsers {
    if (_searchQuery.isEmpty) return _users;
    final query = _searchQuery.toLowerCase();
    return _users.where((user) {
      final name = (user['full_name'] ?? '').toLowerCase();
      final dept = (user['department_name'] ?? '').toLowerCase();
      return name.contains(query) || dept.contains(query);
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Chọn người để chat'),
        backgroundColor: Colors.indigo.shade600,
        elevation: 0,
      ),
      body: Column(
        children: [
          // Search bar
          Container(
            padding: const EdgeInsets.all(16),
            color: Colors.white,
            child: TextField(
              decoration: InputDecoration(
                hintText: 'Tìm kiếm nhân viên...',
                prefixIcon: const Icon(Icons.search),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(24),
                  borderSide: BorderSide(color: Colors.grey.shade300),
                ),
                filled: true,
                fillColor: Colors.grey.shade100,
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              ),
              onChanged: (value) {
                setState(() {
                  _searchQuery = value;
                });
              },
            ),
          ),
          // Users list
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.error_outline, size: 64, color: Colors.red.shade300),
                            const SizedBox(height: 16),
                            Text(_error!),
                            const SizedBox(height: 16),
                            ElevatedButton(
                              onPressed: _loadUsers,
                              child: const Text('Thử lại'),
                            ),
                          ],
                        ),
                      )
                    : _filteredUsers.isEmpty
                        ? Center(
                            child: Text(
                              _searchQuery.isEmpty 
                                  ? 'Không có nhân viên nào' 
                                  : 'Không tìm thấy',
                              style: TextStyle(color: Colors.grey.shade600),
                            ),
                          )
                        : ListView.builder(
                            itemCount: _filteredUsers.length,
                            itemBuilder: (context, index) {
                              final user = _filteredUsers[index];
                              return ListTile(
                                leading: CircleAvatar(
                                  radius: 24,
                                  backgroundColor: Colors.indigo.shade100,
                                  child: Text(
                                    (user['full_name'] ?? 'U')[0].toUpperCase(),
                                    style: TextStyle(
                                      color: Colors.indigo.shade700,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                                title: Text(
                                  user['full_name'] ?? 'Người dùng',
                                  style: const TextStyle(fontWeight: FontWeight.w500),
                                ),
                                subtitle: Text(
                                  user['department_name'] ?? 'Chưa có phòng ban',
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Colors.grey.shade600,
                                  ),
                                ),
                                trailing: Icon(Icons.chevron_right, color: Colors.grey.shade400),
                                onTap: () async {
                                  await Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder: (context) => ChatDetailPage(
                                        conversationId: null,
                                        otherUserId: user['id'],
                                        displayName: user['full_name'] ?? 'Người dùng',
                                        isGroup: false,
                                      ),
                                    ),
                                  );
                                },
                              );
                            },
                          ),
          ),
        ],
      ),
    );
  }
}

// Trang chọn phòng ban để chat
class ChatDepartmentsPage extends StatefulWidget {
  const ChatDepartmentsPage({super.key});

  @override
  State<ChatDepartmentsPage> createState() => _ChatDepartmentsPageState();
}

class _ChatDepartmentsPageState extends State<ChatDepartmentsPage> {
  List<dynamic> _departments = [];
  bool _loading = true;
  String? _error;
  String _searchQuery = '';

  @override
  void initState() {
    super.initState();
    _loadDepartments();
  }

  Future<void> _loadDepartments() async {
    try {
      final token = await EmployeeService.getToken();
      if (token == null) {
        setState(() {
          _error = 'Chưa đăng nhập';
          _loading = false;
        });
        return;
      }

      final response = await BaseApi.get('/chat/departments', token: token);
      print('💬 [Chat] Departments response: $response');
      
      if (response['error'] != null) {
        setState(() {
          _error = response['error'];
          _loading = false;
        });
        return;
      }
      
      if (response['success'] == true) {
        final data = response['data'];
        setState(() {
          _departments = data != null ? List<dynamic>.from(data) : [];
          _loading = false;
          _error = null;
        });
      } else {
        setState(() {
          _error = response['message'] ?? 'Không thể tải danh sách phòng ban';
          _loading = false;
        });
      }
    } catch (e) {
      print('❌ [Chat] Error loading departments: $e');
      setState(() {
        _error = 'Lỗi: $e';
        _loading = false;
      });
    }
  }

  Future<void> _startDepartmentChat(int departmentId, String departmentName) async {
    try {
      final token = await EmployeeService.getToken();
      if (token == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Chưa đăng nhập')),
        );
        return;
      }

      // Show loading
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (context) => const Center(child: CircularProgressIndicator()),
      );

      final response = await BaseApi.post(
        '/chat/department-chat',
        {'department_id': departmentId},
        token: token,
      );

      Navigator.pop(context); // Close loading

      if (response['error'] != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(response['error'])),
        );
        return;
      }

      if (response['success'] == true && response['data'] != null) {
        final conversationId = response['data']['id'];
        if (mounted) {
          Navigator.pushReplacement(
            context,
            MaterialPageRoute(
              builder: (context) => ChatDetailPage(
                conversationId: conversationId,
                otherUserId: null,
                displayName: departmentName,
                isGroup: true,
              ),
            ),
          );
        }
      }
    } catch (e) {
      Navigator.pop(context); // Close loading if still open
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi: $e')),
      );
    }
  }

  List<dynamic> get _filteredDepartments {
    if (_searchQuery.isEmpty) return _departments;
    final query = _searchQuery.toLowerCase();
    return _departments.where((dept) {
      final name = (dept['name'] ?? '').toLowerCase();
      return name.contains(query);
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Chat phòng ban'),
        backgroundColor: Colors.green.shade600,
        elevation: 0,
      ),
      body: Column(
        children: [
          // Search bar
          Container(
            padding: const EdgeInsets.all(16),
            color: Colors.white,
            child: TextField(
              decoration: InputDecoration(
                hintText: 'Tìm kiếm phòng ban...',
                prefixIcon: const Icon(Icons.search),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(24),
                  borderSide: BorderSide(color: Colors.grey.shade300),
                ),
                filled: true,
                fillColor: Colors.grey.shade100,
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              ),
              onChanged: (value) {
                setState(() {
                  _searchQuery = value;
                });
              },
            ),
          ),
          // Departments list
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.error_outline, size: 64, color: Colors.red.shade300),
                            const SizedBox(height: 16),
                            Text(_error!),
                            const SizedBox(height: 16),
                            ElevatedButton(
                              onPressed: _loadDepartments,
                              child: const Text('Thử lại'),
                            ),
                          ],
                        ),
                      )
                    : _filteredDepartments.isEmpty
                        ? Center(
                            child: Text(
                              _searchQuery.isEmpty 
                                  ? 'Không có phòng ban nào' 
                                  : 'Không tìm thấy',
                              style: TextStyle(color: Colors.grey.shade600),
                            ),
                          )
                        : ListView.builder(
                            itemCount: _filteredDepartments.length,
                            itemBuilder: (context, index) {
                              final dept = _filteredDepartments[index];
                              final memberCount = dept['member_count'] ?? 0;
                              return ListTile(
                                leading: CircleAvatar(
                                  radius: 24,
                                  backgroundColor: Colors.green.shade100,
                                  child: Icon(
                                    Icons.group,
                                    color: Colors.green.shade700,
                                    size: 28,
                                  ),
                                ),
                                title: Text(
                                  dept['name'] ?? 'Phòng ban',
                                  style: const TextStyle(fontWeight: FontWeight.w500),
                                ),
                                subtitle: Text(
                                  '$memberCount thành viên',
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Colors.grey.shade600,
                                  ),
                                ),
                                trailing: Icon(Icons.chevron_right, color: Colors.grey.shade400),
                                onTap: () {
                                  _startDepartmentChat(
                                    dept['id'],
                                    dept['name'] ?? 'Phòng ban',
                                  );
                                },
                              );
                            },
                          ),
          ),
        ],
      ),
    );
  }
}

// Trang chat chi tiết
class ChatDetailPage extends StatefulWidget {
  final String? conversationId;
  final int? otherUserId;
  final String displayName;
  final bool isGroup;

  const ChatDetailPage({
    super.key,
    this.conversationId,
    this.otherUserId,
    required this.displayName,
    required this.isGroup,
  });

  @override
  State<ChatDetailPage> createState() => _ChatDetailPageState();
}

class _ChatDetailPageState extends State<ChatDetailPage> {
  List<dynamic> _messages = [];
  final TextEditingController _messageController = TextEditingController();
  bool _loading = true;
  String? _error;
  String? _currentConversationId;
  final ScrollController _scrollController = ScrollController();
  int? _currentUserId;
  bool _uploading = false;
  final ImagePicker _picker = ImagePicker();
  Timer? _pollTimer;
  bool _isLoadingMessages = false;
  int? _lastMessageId;

  String? _avatarUrl(dynamic userId) {
    if (userId == null) return null;
    try {
      final id = int.tryParse('$userId');
      if (id == null) return null;
      return '${BaseApi.baseUrl}/employee/avatar/$id';
    } catch (_) {
      return null;
    }
  }

  @override
  void initState() {
    super.initState();
    _currentConversationId = widget.conversationId;
    _getCurrentUserId();
    _loadMessages();
    _startPolling();
  }

  Future<void> _getCurrentUserId() async {
    try {
      final profile = await EmployeeDataService.getProfile();
      setState(() {
        _currentUserId = profile['data']?['id'];
      });
    } catch (e) {
      print('❌ [Chat] Error getting current user ID: $e');
    }
  }

  void _startPolling() {
    _pollTimer?.cancel();
    _pollTimer = Timer.periodic(const Duration(seconds: 5), (_) {
      if (mounted && _currentConversationId != null) {
        _loadMessages();
      }
    });
  }

  Future<void> _loadMessages() async {
    if (_isLoadingMessages) return;
    _isLoadingMessages = true;
    if (_currentConversationId == null) {
      _isLoadingMessages = false;
      return;
    }

    try {
      final token = await EmployeeService.getToken();
      if (token == null) {
        setState(() {
          _error = 'Chưa đăng nhập';
          _loading = false;
        });
        return;
      }

      final response = await BaseApi.get(
        '/chat/messages/$_currentConversationId',
        token: token,
      );
      
      print('💬 [Chat] Messages response: $response');
      
      if (response['error'] != null) {
        setState(() {
          _error = response['error'];
          _loading = false;
        });
        return;
      }
      
      if (response['success'] == true) {
        final data = response['data'];
        if (!mounted) return;
        setState(() {
          _messages = data != null ? List<dynamic>.from(data) : [];
          _loading = false;
          _error = null;
        });

        // Thông báo nếu có tin nhắn mới (khác id cũ và không phải của mình)
        if (_messages.isNotEmpty) {
          final last = _messages.last;
          final lastId = last['id'] as int?;
          final lastSender = last['sender_id'];
          if (lastId != null && (_lastMessageId == null || lastId > (_lastMessageId ?? 0))) {
            _lastMessageId = lastId;
            if (lastSender != _currentUserId) {
              NotificationService.showSimple(
                title: 'Tin nhắn mới',
                body: last['sender_name'] != null
                    ? 'Từ ${last['sender_name']}'
                    : 'Bạn có tin nhắn mới',
                id: lastId,
              );
            }
          }
        }

        // Scroll to bottom
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (_scrollController.hasClients) {
            _scrollController.animateTo(
              _scrollController.position.maxScrollExtent,
              duration: const Duration(milliseconds: 300),
              curve: Curves.easeOut,
            );
          }
        });
      } else {
        setState(() {
          _error = response['message'] ?? 'Không thể tải tin nhắn';
          _loading = false;
        });
      }
    } catch (e) {
      print('❌ [Chat] Error loading messages: $e');
      setState(() {
        _error = 'Lỗi: $e';
        _loading = false;
      });
    } finally {
      _isLoadingMessages = false;
    }
  }

  Future<void> _sendMessage() async {
    if (_messageController.text.trim().isEmpty) return;

    final messageText = _messageController.text.trim();
    _messageController.clear();

    try {
      final token = await EmployeeService.getToken();
      if (token == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Chưa đăng nhập')),
        );
        return;
      }

      Map<String, dynamic> requestBody = {
        'message_text': messageText,
      };

      if (widget.isGroup && _currentConversationId != null) {
        // Group chat
        requestBody['conversation_id'] = _currentConversationId;
      } else if (widget.otherUserId != null) {
        // 1-1 chat
        requestBody['receiver_id'] = widget.otherUserId;
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không có người nhận')),
        );
        return;
      }

      print('💬 [Chat] Sending message: $requestBody');
      
      final response = await BaseApi.post(
        '/chat/send',
        requestBody,
        token: token,
      );

      print('💬 [Chat] Send response: $response');

      if (response['error'] != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(response['error'])),
        );
        return;
      }

      if (response['success'] == true) {
        // Lấy conversation_id từ response nếu chưa có
        if (_currentConversationId == null && response['data'] != null) {
          setState(() {
            _currentConversationId = response['data']['conversation_id'];
          });
        }
        // Reload messages
        await _loadMessages();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(response['message'] ?? 'Gửi tin nhắn thất bại')),
        );
      }
    } catch (e) {
      print('❌ [Chat] Error sending message: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi: $e')),
      );
    }
  }

  Future<void> _pickAndSendImage() async {
    try {
      final picked = await _picker.pickImage(source: ImageSource.gallery, imageQuality: 80);
      if (picked == null) return;

      final file = File(picked.path);
      final token = await EmployeeService.getToken();
      if (token == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Chưa đăng nhập')),
        );
        return;
      }

      if (!mounted) return;
      setState(() => _uploading = true);

      final uploadRes = await BaseApi.uploadFile('/chat/upload', file, token: token);
      if (uploadRes['error'] != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(uploadRes['error'].toString())),
        );
        return;
      }

      final data = uploadRes['data'] ?? {};
      final fileUrl = data['file_url'];
      final messageType = (data['message_type'] ?? 'IMAGE').toString();

      if (fileUrl == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Upload không thành công')),
        );
        return;
      }

      Map<String, dynamic> requestBody = {
        'message_type': messageType,
        'file_url': fileUrl,
        'message_text': '',
      };

      if (widget.isGroup && _currentConversationId != null) {
        requestBody['conversation_id'] = _currentConversationId;
      } else if (widget.otherUserId != null) {
        requestBody['receiver_id'] = widget.otherUserId;
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không có người nhận')),
        );
        return;
      }

      final sendRes = await BaseApi.post('/chat/send', requestBody, token: token);
      if (sendRes['error'] != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(sendRes['error'].toString())),
        );
        return;
      }

      if (_currentConversationId == null && sendRes['success'] == true && sendRes['data'] != null) {
        setState(() {
          _currentConversationId = sendRes['data']['conversation_id'];
        });
      }

      await _loadMessages();
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi: $e')),
      );
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            if (widget.isGroup)
              Icon(Icons.group, size: 20, color: Colors.white),
            if (widget.isGroup) const SizedBox(width: 8),
            Expanded(
              child: Text(
                widget.displayName,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
        backgroundColor: widget.isGroup ? Colors.green.shade600 : Colors.indigo.shade600,
        elevation: 0,
      ),
      body: Column(
        children: [
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.error_outline, size: 64, color: Colors.red.shade300),
                            const SizedBox(height: 16),
                            Text(_error!),
                            const SizedBox(height: 16),
                            ElevatedButton(
                              onPressed: _loadMessages,
                              child: const Text('Thử lại'),
                            ),
                          ],
                        ),
                      )
                    : _messages.isEmpty
                        ? Center(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  widget.isGroup ? Icons.group : Icons.chat_bubble_outline,
                                  size: 64,
                                  color: Colors.grey.shade400,
                                ),
                                const SizedBox(height: 16),
                                Text(
                                  'Chưa có tin nhắn nào.\nBắt đầu cuộc trò chuyện!',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontSize: 16,
                                    color: Colors.grey.shade600,
                                  ),
                                ),
                              ],
                            ),
                          )
                        : ListView.builder(
                            controller: _scrollController,
                            padding: const EdgeInsets.all(16),
                            itemCount: _messages.length,
                            itemBuilder: (context, index) {
                              final message = _messages[index];
                              final isMe = message['sender_id'] == _currentUserId;
                              final messageType = (message['message_type'] ?? 'TEXT').toString().toUpperCase();
                              final fileUrl = message['file_url'];
                              
                              final avatarUrl = _avatarUrl(message['sender_id']);

                              final bubble = Container(
                                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                                constraints: BoxConstraints(
                                  maxWidth: MediaQuery.of(context).size.width * 0.75,
                                ),
                                decoration: BoxDecoration(
                                  color: isMe 
                                      ? (widget.isGroup ? Colors.green.shade600 : Colors.indigo.shade600)
                                      : Colors.grey.shade200,
                                  borderRadius: BorderRadius.circular(18),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    if (!isMe && widget.isGroup)
                                      Padding(
                                        padding: const EdgeInsets.only(bottom: 4),
                                        child: Text(
                                          message['sender_name'] ?? 'Người dùng',
                                          style: TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.bold,
                                            color: Colors.grey.shade700,
                                          ),
                                        ),
                                      ),
                                    if (messageType == 'IMAGE' && fileUrl != null)
                                      ClipRRect(
                                        borderRadius: BorderRadius.circular(12),
                                        child: Image.network(
                                          fileUrl,
                                          fit: BoxFit.cover,
                                          width: MediaQuery.of(context).size.width * 0.6,
                                          loadingBuilder: (context, child, progress) {
                                            if (progress == null) return child;
                                            return SizedBox(
                                              height: 160,
                                              child: Center(
                                                child: CircularProgressIndicator(
                                                  value: progress.expectedTotalBytes != null
                                                      ? progress.cumulativeBytesLoaded / (progress.expectedTotalBytes ?? 1)
                                                      : null,
                                                ),
                                              ),
                                            );
                                          },
                                          errorBuilder: (_, __, ___) => Container(
                                            width: MediaQuery.of(context).size.width * 0.6,
                                            height: 160,
                                            color: Colors.black12,
                                            alignment: Alignment.center,
                                            child: const Text('Không tải được ảnh'),
                                          ),
                                        ),
                                      )
                                    else
                                      Text(
                                        (message['message_text'] ?? '').isNotEmpty
                                            ? message['message_text']
                                            : (messageType == 'FILE' ? '[Tệp]' : ''),
                                        style: TextStyle(
                                          color: isMe ? Colors.white : Colors.black87,
                                          fontSize: 15,
                                        ),
                                      ),
                                    const SizedBox(height: 4),
                                    Text(
                                      _formatTime(message['created_at']),
                                      style: TextStyle(
                                        fontSize: 11,
                                        color: isMe ? Colors.white70 : Colors.grey.shade600,
                                      ),
                                    ),
                                  ],
                                ),
                              );

                              return Padding(
                                padding: const EdgeInsets.only(bottom: 12),
                                child: Row(
                                  mainAxisAlignment: isMe ? MainAxisAlignment.end : MainAxisAlignment.start,
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    if (!isMe)
                                      Padding(
                                        padding: const EdgeInsets.only(right: 8),
                                        child: CircleAvatar(
                                          radius: 18,
                                          backgroundColor: Colors.grey.shade300,
                                          backgroundImage: avatarUrl != null ? NetworkImage(avatarUrl) : null,
                                          child: avatarUrl == null
                                              ? (() {
                                                  final rawName = (message['sender_name'] ?? 'U').toString().trim();
                                                  final initial = rawName.isNotEmpty ? rawName[0].toUpperCase() : 'U';
                                                  return Text(
                                                    initial,
                                                    style: const TextStyle(
                                                      color: Colors.white,
                                                      fontWeight: FontWeight.bold,
                                                    ),
                                                  );
                                                })()
                                              : null,
                                        ),
                                      ),
                                    Flexible(child: bubble),
                                  ],
                                ),
                              );
                            },
                          ),
          ),
          // Input area
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
            decoration: BoxDecoration(
              color: Colors.white,
              boxShadow: [
                BoxShadow(
                  color: Colors.grey.shade300,
                  blurRadius: 4,
                  offset: const Offset(0, -2),
                ),
              ],
            ),
            child: SafeArea(
              child: Row(
                children: [
                  IconButton(
                    icon: _uploading
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.photo, color: Colors.indigo),
                    onPressed: _uploading ? null : _pickAndSendImage,
                    tooltip: 'Gửi ảnh',
                  ),
                  Expanded(
                    child: TextField(
                      controller: _messageController,
                      decoration: InputDecoration(
                        hintText: 'Nhập tin nhắn...',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(24),
                          borderSide: BorderSide(color: Colors.grey.shade300),
                        ),
                        filled: true,
                        fillColor: Colors.grey.shade100,
                        contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                      ),
                      textInputAction: TextInputAction.send,
                      onSubmitted: (_) => _sendMessage(),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    decoration: BoxDecoration(
                      color: widget.isGroup ? Colors.green.shade600 : Colors.indigo.shade600,
                      shape: BoxShape.circle,
                    ),
                    child: IconButton(
                      icon: const Icon(Icons.send, color: Colors.white),
                      onPressed: _sendMessage,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  String _formatTime(String? dateTime) {
    if (dateTime == null) return '';
    try {
      final dt = DateTime.parse(dateTime);
      final now = DateTime.now();
      final diff = now.difference(dt);

      if (diff.inMinutes < 1) return 'Vừa xong';
      if (diff.inHours < 1) return '${diff.inMinutes} phút';
      return '${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
    } catch (e) {
      return '';
    }
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    _messageController.dispose();
    _scrollController.dispose();
    super.dispose();
  }
}
