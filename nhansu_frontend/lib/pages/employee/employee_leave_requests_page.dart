import 'package:flutter/material.dart';
import '../../services/leave_service.dart';
import 'package:intl/intl.dart';

class EmployeeLeaveRequestsPage extends StatefulWidget {
  const EmployeeLeaveRequestsPage({Key? key}) : super(key: key);

  @override
  State<EmployeeLeaveRequestsPage> createState() =>
      _EmployeeLeaveRequestsPageState();
}

class _EmployeeLeaveRequestsPageState extends State<EmployeeLeaveRequestsPage> {
  List<dynamic> leaveRequests = [];
  bool isLoading = true;

  @override
  void initState() {
    super.initState();
    loadLeaveRequests();
  }

  Future<void> loadLeaveRequests() async {
    setState(() => isLoading = true);
    try {
      final requests = await LeaveService.getMyLeaveRequests();
      setState(() {
        leaveRequests = requests;
        isLoading = false;
      });
    } catch (e) {
      setState(() => isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Lỗi: $e')),
        );
      }
    }
  }

  Future<void> _showCreateDialog() async {
    // Lưu context của parent widget trước khi mở dialog
    final scaffoldContext = context;
    
    final startDateController = TextEditingController();
    final endDateController = TextEditingController();
    final reasonController = TextEditingController();
    String selectedLeaveType = 'ANNUAL';
    DateTime? startDate;
    DateTime? endDate;

    await showDialog(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (dialogContext, setDialogState) => AlertDialog(
          title: const Text('Tạo đơn nghỉ phép'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<String>(
                  value: selectedLeaveType,
                  decoration: const InputDecoration(
                    labelText: 'Loại nghỉ phép',
                    border: OutlineInputBorder(),
                  ),
                  items: const [
                    DropdownMenuItem(value: 'ANNUAL', child: Text('Phép năm')),
                    DropdownMenuItem(value: 'SICK', child: Text('Nghỉ ốm')),
                    DropdownMenuItem(value: 'PERSONAL', child: Text('Nghỉ cá nhân')),
                    DropdownMenuItem(value: 'UNPAID', child: Text('Nghỉ không lương')),
                  ],
                  onChanged: (value) {
                    setDialogState(() {
                      selectedLeaveType = value ?? 'ANNUAL';
                    });
                  },
                ),
                const SizedBox(height: 16),
                InkWell(
                  onTap: () async {
                    final date = await showDatePicker(
                      context: dialogContext,
                      initialDate: DateTime.now(),
                      firstDate: DateTime.now(),
                      lastDate: DateTime.now().add(const Duration(days: 365)),
                    );
                    if (date != null) {
                      setDialogState(() {
                        startDate = date;
                        startDateController.text =
                            DateFormat('yyyy-MM-dd').format(date);
                      });
                    }
                  },
                  child: InputDecorator(
                    decoration: const InputDecoration(
                      labelText: 'Từ ngày',
                      border: OutlineInputBorder(),
                      suffixIcon: Icon(Icons.calendar_today),
                    ),
                    child: Text(
                      startDate != null
                          ? DateFormat('dd/MM/yyyy').format(startDate!)
                          : 'Chọn ngày',
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                InkWell(
                  onTap: () async {
                    final date = await showDatePicker(
                      context: dialogContext,
                      initialDate: startDate ?? DateTime.now(),
                      firstDate: startDate ?? DateTime.now(),
                      lastDate: DateTime.now().add(const Duration(days: 365)),
                    );
                    if (date != null) {
                      setDialogState(() {
                        endDate = date;
                        endDateController.text =
                            DateFormat('yyyy-MM-dd').format(date);
                      });
                    }
                  },
                  child: InputDecorator(
                    decoration: const InputDecoration(
                      labelText: 'Đến ngày',
                      border: OutlineInputBorder(),
                      suffixIcon: Icon(Icons.calendar_today),
                    ),
                    child: Text(
                      endDate != null
                          ? DateFormat('dd/MM/yyyy').format(endDate!)
                          : 'Chọn ngày',
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: reasonController,
                  decoration: const InputDecoration(
                    labelText: 'Lý do nghỉ phép',
                    border: OutlineInputBorder(),
                  ),
                  maxLines: 3,
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('Hủy'),
            ),
            ElevatedButton(
              onPressed: () async {
                if (startDate == null ||
                    endDate == null ||
                    reasonController.text.isEmpty) {
                  ScaffoldMessenger.of(dialogContext).showSnackBar(
                    const SnackBar(content: Text('Vui lòng điền đầy đủ thông tin')),
                  );
                  return;
                }

                if (endDate!.isBefore(startDate!)) {
                  ScaffoldMessenger.of(dialogContext).showSnackBar(
                    const SnackBar(content: Text('Ngày kết thúc phải sau ngày bắt đầu')),
                  );
                  return;
                }

                // Đóng dialog trước
                Navigator.pop(dialogContext);
                
                // Đợi một chút để dialog đóng hoàn toàn
                await Future.delayed(const Duration(milliseconds: 100));
                
                // Sau đó mới gọi API và hiển thị SnackBar
                final result = await LeaveService.createLeaveRequest(
                  leaveType: selectedLeaveType,
                  startDate: startDateController.text,
                  endDate: endDateController.text,
                  reason: reasonController.text,
                );

                // Kiểm tra mounted và sử dụng context của parent widget
                if (mounted) {
                  if (result['success'] == true) {
                    ScaffoldMessenger.of(scaffoldContext).showSnackBar(
                      const SnackBar(content: Text('Tạo đơn nghỉ phép thành công')),
                    );
                    loadLeaveRequests();
                  } else {
                    ScaffoldMessenger.of(scaffoldContext).showSnackBar(
                      SnackBar(content: Text(result['error'] ?? 'Có lỗi xảy ra')),
                    );
                  }
                }
              },
              child: const Text('Tạo đơn'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _cancelLeaveRequest(int id) async {
    // Lưu context của parent widget
    final scaffoldContext = context;
    
    final confirm = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Xác nhận'),
        content: const Text('Bạn có chắc chắn muốn hủy đơn nghỉ phép này?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Không'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Có'),
          ),
        ],
      ),
    );

    if (confirm == true) {
      // Đợi dialog đóng hoàn toàn
      await Future.delayed(const Duration(milliseconds: 100));
      
      final result = await LeaveService.cancelLeaveRequest(id);
      if (mounted) {
        if (result['success'] == true) {
          ScaffoldMessenger.of(scaffoldContext).showSnackBar(
            const SnackBar(content: Text('Hủy đơn nghỉ phép thành công')),
          );
          loadLeaveRequests();
        } else {
          ScaffoldMessenger.of(scaffoldContext).showSnackBar(
            SnackBar(content: Text(result['error'] ?? 'Có lỗi xảy ra')),
          );
        }
      }
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'PENDING':
        return Colors.orange;
      case 'APPROVED':
        return Colors.green;
      case 'REJECTED':
        return Colors.red;
      case 'CANCELLED':
        return Colors.grey;
      default:
        return Colors.blue;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Đơn nghỉ phép'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: loadLeaveRequests,
          ),
        ],
      ),
      body: isLoading
          ? const Center(child: CircularProgressIndicator())
          : leaveRequests.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.calendar_today, size: 64, color: Colors.grey),
                      const SizedBox(height: 16),
                      const Text(
                        'Chưa có đơn nghỉ phép',
                        style: TextStyle(fontSize: 16, color: Colors.grey),
                      ),
                      const SizedBox(height: 16),
                      ElevatedButton.icon(
                        onPressed: _showCreateDialog,
                        icon: const Icon(Icons.add),
                        label: const Text('Tạo đơn nghỉ phép'),
                      ),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: loadLeaveRequests,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: leaveRequests.length,
                    itemBuilder: (context, index) {
                      final request = leaveRequests[index];
                      final status = request['status'] ?? 'PENDING';
                      final canCancel = status == 'PENDING';

                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        child: ListTile(
                          contentPadding: const EdgeInsets.all(16),
                          title: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  LeaveService.getLeaveTypeDisplay(
                                      request['leave_type'] ?? ''),
                                  style: const TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: _getStatusColor(status).withOpacity(0.2),
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                child: Text(
                                  LeaveService.getStatusDisplay(status),
                                  style: TextStyle(
                                    color: _getStatusColor(status),
                                    fontSize: 12,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const SizedBox(height: 8),
                              Text(
                                'Từ: ${DateFormat('dd/MM/yyyy').format(DateTime.parse(request['start_date']))}',
                              ),
                              Text(
                                'Đến: ${DateFormat('dd/MM/yyyy').format(DateTime.parse(request['end_date']))}',
                              ),
                              Text('Số ngày: ${request['total_days']} ngày'),
                              if (request['reason'] != null) ...[
                                const SizedBox(height: 4),
                                Text(
                                  'Lý do: ${request['reason']}',
                                  style: const TextStyle(fontStyle: FontStyle.italic),
                                ),
                              ],
                              if (request['rejection_reason'] != null) ...[
                                const SizedBox(height: 4),
                                Text(
                                  'Lý do từ chối: ${request['rejection_reason']}',
                                  style: const TextStyle(
                                    color: Colors.red,
                                    fontStyle: FontStyle.italic,
                                  ),
                                ),
                              ],
                            ],
                          ),
                          trailing: canCancel
                              ? IconButton(
                                  icon: const Icon(Icons.cancel, color: Colors.red),
                                  onPressed: () => _cancelLeaveRequest(request['id']),
                                )
                              : null,
                          onTap: () {
                            // Show detail dialog
                            showDialog(
                              context: context,
                              builder: (context) => AlertDialog(
                                title: const Text('Chi tiết đơn nghỉ phép'),
                                content: SingleChildScrollView(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Text('Loại: ${LeaveService.getLeaveTypeDisplay(request['leave_type'] ?? '')}'),
                                      Text('Từ: ${DateFormat('dd/MM/yyyy').format(DateTime.parse(request['start_date']))}'),
                                      Text('Đến: ${DateFormat('dd/MM/yyyy').format(DateTime.parse(request['end_date']))}'),
                                      Text('Số ngày: ${request['total_days']} ngày'),
                                      Text('Trạng thái: ${LeaveService.getStatusDisplay(status)}'),
                                      if (request['reason'] != null)
                                        Text('Lý do: ${request['reason']}'),
                                      if (request['rejection_reason'] != null)
                                        Text(
                                          'Lý do từ chối: ${request['rejection_reason']}',
                                          style: const TextStyle(color: Colors.red),
                                        ),
                                    ],
                                  ),
                                ),
                                actions: [
                                  TextButton(
                                    onPressed: () => Navigator.pop(context),
                                    child: const Text('Đóng'),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                      );
                    },
                  ),
                ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showCreateDialog,
        icon: const Icon(Icons.add),
        label: const Text('Tạo đơn nghỉ phép'),
      ),
    );
  }
}

