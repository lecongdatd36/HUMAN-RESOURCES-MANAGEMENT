import 'dart:async';

import 'package:flutter/material.dart';

import '../../services/base_api.dart';
import '../../services/employee_service.dart';

class EmployeeFaqPage extends StatefulWidget {
  const EmployeeFaqPage({super.key});

  @override
  State<EmployeeFaqPage> createState() => _EmployeeFaqPageState();
}

class _EmployeeFaqPageState extends State<EmployeeFaqPage> {
  final TextEditingController _controller = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  final List<_ChatMessage> _messages = [];
  bool _loading = false;
  Timer? _typingTimer;

  @override
  void initState() {
    super.initState();
    // Chào hỏi ban đầu
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _addBotMessage('Xin chào! Tôi có thể giúp gì cho bạn? Hãy hỏi về nghỉ phép, lương, chấm công...');
    });
  }

  @override
  void dispose() {
    _typingTimer?.cancel();
    _controller.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  void _addBotMessage(String text) {
    if (!mounted) return;
    final botMsg = _ChatMessage(role: _ChatRole.bot, text: text, isTyping: true);
    botMsg.displayedText = '';
    setState(() {
      _messages.add(botMsg);
    });
    _scrollToBottom();
    
    // Typewriter effect
    int currentIndex = 0;
    _typingTimer?.cancel();
    _typingTimer = Timer.periodic(const Duration(milliseconds: 30), (timer) {
      if (!mounted || currentIndex >= text.length) {
        timer.cancel();
        if (mounted) {
          setState(() {
            botMsg.isTyping = false;
            botMsg.displayedText = text;
          });
          _scrollToBottom();
        }
        return;
      }
      if (mounted) {
        setState(() {
          botMsg.displayedText = text.substring(0, currentIndex + 1);
        });
        currentIndex++;
      }
    });
  }

  Future<void> _sendMessage() async {
    final text = _controller.text.trim();
    if (text.isEmpty || _loading) return;
    
    setState(() {
      _messages.add(_ChatMessage(role: _ChatRole.user, text: text));
      _loading = true;
      _controller.clear();
    });
    _scrollToBottom();
    
    try {
      final token = await EmployeeService.getToken();
      if (token == null) {
        _addBotMessage('Bạn chưa đăng nhập.');
        return;
      }
      
      final encoded = Uri.encodeQueryComponent(text);
      final res = await BaseApi.get('/faq/search?q=$encoded', token: token);
      
      if (res['error'] != null) {
        _addBotMessage('Lỗi: ${res['error']}');
        return;
      }
      
      dynamic data = res['data'];
      if (data == null && res is List) {
        data = res;
      }
      
      if (data is List && data.isNotEmpty) {
        final top = data.first;
        final answer = top['answer'] ?? 'Mình không tìm thấy câu trả lời.';
        _addBotMessage(answer.toString());
      } else {
        _addBotMessage('Mình không tìm thấy câu trả lời. Thử từ khóa khác nhé. Ví dụ: nghỉ phép, lương, chấm công, QR...');
      }
    } catch (e) {
      _addBotMessage('Lỗi: $e');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Hỏi đáp nhanh'),
        backgroundColor: Colors.indigo.shade600,
        foregroundColor: Colors.white,
        elevation: 0,
      ),
      body: Column(
        children: [
          Expanded(
            child: ListView.builder(
              controller: _scrollController,
              padding: const EdgeInsets.all(16),
              itemCount: _messages.length,
              itemBuilder: (context, index) {
                final msg = _messages[index];
                final isUser = msg.role == _ChatRole.user;
                return Align(
                  alignment: isUser ? Alignment.centerRight : Alignment.centerLeft,
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    constraints: BoxConstraints(
                      maxWidth: MediaQuery.of(context).size.width * 0.75,
                    ),
                    decoration: BoxDecoration(
                      color: isUser ? Colors.indigo.shade600 : Colors.grey.shade200,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Flexible(
                          child: Text(
                            msg.displayedText,
                            style: TextStyle(
                              color: isUser ? Colors.white : Colors.black87,
                              fontSize: 15,
                            ),
                          ),
                        ),
                        if (msg.isTyping && !isUser)
                          Padding(
                            padding: const EdgeInsets.only(left: 2),
                            child: _TypingCursor(),
                          ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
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
                  Expanded(
                    child: TextField(
                      controller: _controller,
                      decoration: const InputDecoration(
                        hintText: 'Hỏi về nghỉ phép, lương, chấm công...',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                      textInputAction: TextInputAction.send,
                      onSubmitted: (_) => _sendMessage(),
                    ),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton(
                    onPressed: _loading ? null : _sendMessage,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.indigo.shade600,
                      foregroundColor: Colors.white,
                    ),
                    child: _loading
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                          )
                        : const Icon(Icons.send, size: 18),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

enum _ChatRole { user, bot }

class _ChatMessage {
  final _ChatRole role;
  final String text;
  bool isTyping;
  String displayedText;
  
  _ChatMessage({
    required this.role,
    required this.text,
    this.isTyping = false,
  }) : displayedText = text;
}

class _TypingCursor extends StatefulWidget {
  @override
  State<_TypingCursor> createState() => _TypingCursorState();
}

class _TypingCursorState extends State<_TypingCursor> with SingleTickerProviderStateMixin {
  late AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      duration: const Duration(milliseconds: 500),
      vsync: this,
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: _controller,
      child: const Text(
        '|',
        style: TextStyle(
          color: Colors.black87,
          fontSize: 15,
          fontWeight: FontWeight.bold,
        ),
      ),
    );
  }
}





