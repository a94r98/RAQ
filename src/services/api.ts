import { FullAppState, Message, MemoryItem, UISchema } from '../types';
import { auth } from './firebase';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const user = auth.currentUser;
  if (user) {
    headers['x-user-id'] = user.uid;
    try {
      const token = await user.getIdToken();
      headers['Authorization'] = `Bearer ${token}`;
    } catch {
      // ignore token error, user-id is already passed
    }
  }
  return headers;
}

export const api = {
  async getState(): Promise<FullAppState> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/state', { headers });
    if (!res.ok) throw new Error('Failed to fetch state');
    return res.json();
  },

  async syncState(partialState: Partial<FullAppState>): Promise<FullAppState> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/state', {
      method: 'POST',
      headers,
      body: JSON.stringify(partialState),
    });
    if (!res.ok) throw new Error('Failed to sync state');
    const data = await res.json();
    return data.state;
  },

  async sendMessage(message: string, history: Message[]): Promise<{ message: Message; state: FullAppState }> {
    const headers = await getAuthHeaders();
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message, history }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Error sending message' }));
        throw new Error(err.error || `HTTP ${res.status}: Failed to send message`);
      }
      return await res.json();
    } catch (firstErr: any) {
      console.warn('Initial chat request failed, retrying once...', firstErr);
      await new Promise((resolve) => setTimeout(resolve, 600));
      const retryRes = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message, history }),
      });
      if (!retryRes.ok) {
        const err = await retryRes.json().catch(() => ({ error: 'Error sending message' }));
        throw new Error(err.error || `HTTP ${retryRes.status}: Failed to send message`);
      }
      return await retryRes.json();
    }
  },

  async confirmAction(confirmationId: string, approved: boolean): Promise<{ state: FullAppState; approved: boolean }> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/confirm-action', {
      method: 'POST',
      headers,
      body: JSON.stringify({ confirmationId, approved }),
    });
    if (!res.ok) throw new Error('Failed to confirm action');
    return res.json();
  },

  async saveMemory(item: Partial<MemoryItem>): Promise<any> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/memory', {
      method: 'POST',
      headers,
      body: JSON.stringify(item),
    });
    if (!res.ok) throw new Error('Failed to save memory');
    return res.json();
  },

  async deleteMemory(id: string): Promise<any> {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/memory/${id}`, {
      method: 'DELETE',
      headers,
    });
    if (!res.ok) throw new Error('Failed to delete memory');
    return res.json();
  },

  async createRecord(domainId: string, data: Record<string, any>, tags: string[] = []): Promise<any> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/records', {
      method: 'POST',
      headers,
      body: JSON.stringify({ domainId, data, tags }),
    });
    if (!res.ok) throw new Error('Failed to create record');
    return res.json();
  },

  async updateRecord(id: string, data: Record<string, any>): Promise<any> {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/records/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ data }),
    });
    if (!res.ok) throw new Error('Failed to update record');
    return res.json();
  },

  async deleteRecord(id: string): Promise<any> {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/records/${id}`, {
      method: 'DELETE',
      headers,
    });
    if (!res.ok) throw new Error('Failed to delete record');
    return res.json();
  },

  async createGoal(goal: any): Promise<any> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/goals', {
      method: 'POST',
      headers,
      body: JSON.stringify(goal),
    });
    if (!res.ok) throw new Error('Failed to create goal');
    return res.json();
  },

  async updateGoal(id: string, goal: any): Promise<any> {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/goals/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(goal),
    });
    if (!res.ok) throw new Error('Failed to update goal');
    return res.json();
  },

  async updateUISchema(schema: Partial<UISchema>): Promise<any> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/ui-schema', {
      method: 'POST',
      headers,
      body: JSON.stringify(schema),
    });
    if (!res.ok) throw new Error('Failed to update UI schema');
    return res.json();
  },

  async saveUIVersion(name: string, note?: string): Promise<any> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/ui-versions', {
      method: 'POST',
      headers,
      body: JSON.stringify({ name, note }),
    });
    if (!res.ok) throw new Error('Failed to save UI version');
    return res.json();
  },

  async restoreUIVersion(id: string): Promise<any> {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/ui-versions/${id}/restore`, {
      method: 'POST',
      headers,
    });
    if (!res.ok) throw new Error('Failed to restore UI version');
    return res.json();
  },

  async resetZeroStart(): Promise<FullAppState> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/reset', {
      method: 'POST',
      headers,
    });
    if (!res.ok) throw new Error('Failed to reset app state');
    const data = await res.json();
    return data.state;
  },

  async importBackup(data: FullAppState): Promise<FullAppState> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/backup/import', {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to import backup');
    const result = await res.json();
    return result.state;
  },
};
