import SwiftUI

struct TaskItem: Identifiable, Equatable {
    let id = UUID()
    var title: String
    var done = false
}

@MainActor
@Observable
final class TaskStore {
    var tasks: [TaskItem] = []
    var isLoading = false
    var errorMessage: String?
    var lastSyncSucceeded = false

    func load() async {
        isLoading = true
        try? await Task.sleep(for: .seconds(1)) // stands in for a network call
        tasks = [
            TaskItem(title: "Book the dentist"),
            TaskItem(title: "Send the proposal", done: true),
            TaskItem(title: "Renew the car insurance"),
        ]
        isLoading = false
    }

    func add(title: String) {
        let trimmed = title.trimmingCharacters(in: .whitespaces)
        if trimmed.isEmpty {
            errorMessage = "Give the task a name."
            return
        }
        errorMessage = nil
        tasks.insert(TaskItem(title: trimmed), at: 0)
    }

    func toggle(_ task: TaskItem) {
        guard let index = tasks.firstIndex(of: task) else { return }
        tasks[index].done.toggle()
    }

    func delete(at offsets: IndexSet) {
        tasks.remove(atOffsets: offsets)
    }

    func sync() async {
        isLoading = true
        try? await Task.sleep(for: .seconds(1)) // stands in for a network call
        isLoading = false
        lastSyncSucceeded = true
    }

    var remaining: Int { tasks.filter { !$0.done }.count }
}

struct TaskListView: View {
    @State private var store = TaskStore()
    @State private var newTitle = ""
    @State private var showSynced = false

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                HStack {
                    TextField("New task", text: $newTitle)
                        .textFieldStyle(.roundedBorder)
                    Button("Add") {
                        store.add(title: newTitle)
                        if store.errorMessage == nil { newTitle = "" }
                    }
                }
                .padding()

                if let message = store.errorMessage {
                    Text(message)
                        .foregroundStyle(.red)
                        .font(.footnote)
                        .padding(.horizontal)
                }

                if store.isLoading {
                    ProgressView()
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    List {
                        Section("\(store.remaining) left") {
                            ForEach(store.tasks) { task in
                                TaskRow(task: task) { store.toggle(task) }
                            }
                            .onDelete { store.delete(at: $0) }
                        }
                    }
                }
            }
            .navigationTitle("Tasks")
            .toolbar {
                Button("Sync") {
                    Task {
                        await store.sync()
                        showSynced = store.lastSyncSucceeded
                    }
                }
            }
            .sheet(isPresented: $showSynced) {
                SyncedView { showSynced = false }
            }
            .task { await store.load() }
        }
    }
}

struct TaskRow: View {
    let task: TaskItem
    let onToggle: () -> Void

    var body: some View {
        HStack {
            Image(systemName: task.done ? "checkmark.circle.fill" : "circle")
                .foregroundStyle(task.done ? .green : .secondary)
                .onTapGesture(perform: onToggle)
            Text(task.title)
                .strikethrough(task.done)
                .foregroundStyle(task.done ? .secondary : .primary)
        }
    }
}

struct SyncedView: View {
    let onDone: () -> Void

    var body: some View {
        VStack(spacing: 16) {
            Image(systemName: "checkmark.circle.fill")
                .font(.system(size: 64))
                .foregroundStyle(.green)
            Text("Everything is synced")
                .font(.title3)
            Button("Done", action: onDone)
        }
        .padding()
    }
}

@main
struct TasksApp: App {
    var body: some Scene {
        WindowGroup { TaskListView() }
    }
}
