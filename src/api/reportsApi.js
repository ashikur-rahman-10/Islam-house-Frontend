export const report = (api, name, params) => api.get(`/reports/${name}`, { params }).then((r) => r.data);
export const downloadReport = async (api, name, params, filename) => {
  const res = await api.get(`/reports/${name}`, { params: { ...params, format: 'xlsx' }, responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url; a.download = `${filename}.xlsx`; a.click();
  URL.revokeObjectURL(url);
};
