import 'dart:async';

import 'package:flutter/material.dart';

import '../../services/base_api.dart';
import '../../services/employee_service.dart';

class EmployeeAiChatPage extends StatefulWidget {
  final String? initialQuestion;
  const EmployeeAiChatPage({super.key, this.initialQuestion});

  @override
  State<EmployeeAiChatPage> createState() => _EmployeeAiChatPageState();
}

class _EmployeeAiChatPageState extends State<EmployeeAiChatPage> {
  final TextEditingController _controller = TextEditingController();
  final List<_Message> _messages = [];
  bool _loading = false;
  Timer? _typingTimer;

  @override
  void initState() {
    super.initState();
    if (widget.initialQuestion != null && widget.initialQuestion!.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _controller.text = widget.initialQuestion!;
        _send();
      });
    }
  }

  @override
  void dispose() {
    _typingTimer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    final text = _controller.text.trim();
    if (text.isEmpty || _loading) return;
    setState(() {
      _messages.add(_Message(role: _Role.user, text: text));
      _loading = true;
      _controller.clear();
    });
    try {
      final token = await EmployeeService.getToken();
      if (token == null) {
        _pushBot("Bạn chưa đăng nhập.");
        return;
      }
      final res = await BaseApi.get('/faq/search?q=${Uri.encodeQueryComponent(text)}', token: token);
      if (res['error'] != null) {
        _pushBot('Lỗi: ${res['error']}');
        return;
      }
      final data = res['data'];
      if (data is List && data.isNotEmpty) {
        final top = data.first;
        final answer = top['answer'] ?? 'Mình không tìm thấy câu trả lời.';
        _pushBot(answer.toString());
      } else {
        _pushBot('Mình không tìm thấy câu trả lời. Thử từ khóa khác nhé.');
      }
    } catch (e) {
      _pushBot('Lỗi: $e');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _pushBot(String fullText) {
    if (!mounted) return;
    final botMsg = _Message(role: _Role.bot, text: fullText, isTyping: true);
    botMsg.displayedText = '';
    setState(() {
      _messages.add(botMsg);
    });
    
    // Hiệu ứng gõ từng ký tự
    int currentIndex = 0;
    _typingTimer?.cancel();
    _typingTimer = Timer.periodic(const Duration(milliseconds: 30), (timer) {
      if (!mounted || currentIndex >= fullText.length) {
        timer.cancel();
        if (mounted) {
          setState(() {
            botMsg.isTyping = false;
            botMsg.displayedText = fullText;
          });
        }
        return;
      }
      if (mounted) {
        setState(() {
          botMsg.displayedText = fullText.substring(0, currentIndex + 1);
        });
        currentIndex++;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Chat AI (FAQ)'),
        backgroundColor: Colors.indigo.shade600,
        foregroundColor: Colors.white,
      ),
      body: Column(
        children: [
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: _messages.length,
              itemBuilder: (context, index) {
                final msg = _messages[index];
                final isUser = msg.role == _Role.user;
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
                      onSubmitted: (_) => _send(),
                    ),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton(
                    onPressed: _loading ? null : _send,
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

enum _Role { user, bot }

class _Message {
  final _Role role;
  final String text;
  bool isTyping;
  String displayedText;
  
  _Message({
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





