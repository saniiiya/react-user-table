import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import './DataTable.css';

function DataTable() {
  const [records, setRecords] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortColumn, setSortColumn] = useState('');
  const [sortDirection, setSortDirection] = useState('asc');
  const [checkedIds, setCheckedIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 5;

  // Fetch user data once on mount
  useEffect(() => {
    axios.get('https://jsonplaceholder.typicode.com/users')
      .then(res => {
        const enriched = res.data.map(item => ({
          ...item,
          status: Math.random() > 0.5 ? 'Active' : 'Inactive'
        }));
        setRecords(enriched);
      })
      .catch(err => console.error('Fetch error:', err));
  }, []);

  // Filter based on search and status dropdown
  const filtered = records.filter(item => {
    const matchSearch = item.name.toLowerCase().includes(searchText.toLowerCase()) ||
                        item.email.toLowerCase().includes(searchText.toLowerCase());
    const matchStatus = statusFilter === 'All' || item.status === statusFilter;
    return matchSearch && matchStatus;
  });

  // Sort logic — flip direction if same column
  const sorted = [...filtered].sort((a, b) => {
    if (!sortColumn) return 0;
    const valA = a[sortColumn]?.toString().toLowerCase();
    const valB = b[sortColumn]?.toString().toLowerCase();
    return sortDirection === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
  });

  // Slice for pagination
  const displayedRecords = sorted.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  // Toggle sorting column and direction
  const sortByColumn = (col) => {
    if (sortColumn === col) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(col);
      setSortDirection('asc');
    }
  };

  // Row actions
  const logEdit = (item) => {
    alert(`Editing user:\n\nName: ${item.name}\nEmail: ${item.email}`);
  };

  const removeRecord = (id) => {
    setRecords(records.filter(item => item.id !== id));
    setCheckedIds(checkedIds.filter(cid => cid !== id));
  };

  const flipStatus = (id) => {
    setRecords(records.map(item =>
      item.id === id ? { ...item, status: item.status === 'Active' ? 'Inactive' : 'Active' } : item
    ));
  };

  const toggleCheck = (id) => {
    setCheckedIds(checkedIds.includes(id)
      ? checkedIds.filter(cid => cid !== id)
      : [...checkedIds, id]
    );
  };

  // Prepare export data 
  const compileExportData = () => {
    const data = records.filter(item =>
      checkedIds.length === 0 || checkedIds.includes(item.id)
    );
    return data.map(item => ({
      ID: item.id,
      Name: item.name,
      Email: item.email,
      Status: item.status
    }));
  };

  const exportCSV = () => {
    const data = compileExportData();
    const csv = [
      ['ID', 'Name', 'Email', 'Status'],
      ...data.map(row => [row.ID, row.Name, row.Email, row.Status])
    ].map(r => r.join(',')).join('\n');
    saveAs(new Blob([csv], { type: 'text/csv' }), 'users.csv');
  };

  const exportExcel = () => {
    const data = compileExportData();
    const sheet = XLSX.utils.json_to_sheet(data);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Users');
    const buffer = XLSX.write(book, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([buffer], { type: 'application/octet-stream' }), 'users.xlsx');
  };

  const exportPDF = () => {
    const data = compileExportData();
    const doc = new jsPDF();
    doc.text('User Records', 14, 10);
    doc.autoTable({
      head: [['ID', 'Name', 'Email', 'Status']],
      body: data.map(row => [row.ID, row.Name, row.Email, row.Status])
    });
    doc.save('users.pdf');
  };

  return (
    <div className="container mt-4">
      <h2 className="mb-4">User Records</h2>

      {/* Search and Filter */}
      <div className="d-flex justify-content-between mb-3">
        <input
          type="text"
          placeholder="Search name or email"
          className="form-control w-50 me-2"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
        <select
          className="form-select w-25"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Export Buttons */}
      <div className="mb-2">
        <button className="btn btn-success me-2" onClick={exportCSV}>CSV</button>
        <button className="btn btn-info me-2" onClick={exportExcel}>Excel</button>
        <button className="btn btn-danger" onClick={exportPDF}>PDF</button>
      </div>

      {/* Record Count */}
      <p className="text-muted">Showing {displayedRecords.length} of {filtered.length} filtered records</p>

      {/* Table */}
      <table className="table table-bordered table-striped">
        <thead className="table-dark">
          <tr>
            <th>Select</th>
            <th>ID</th>
            <th onClick={() => sortByColumn('name')} style={{ cursor: 'pointer' }}>
              Name {sortColumn === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}
            </th>
            <th onClick={() => sortByColumn('email')} style={{ cursor: 'pointer' }}>
              Email {sortColumn === 'email' && (sortDirection === 'asc' ? '↑' : '↓')}
            </th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {displayedRecords.length > 0 ? (
            displayedRecords.map(item => (
              <tr key={item.id}>
                <td>
                  <input
                    type="checkbox"
                    checked={checkedIds.includes(item.id)}
                    onChange={() => toggleCheck(item.id)}
                  />
                </td>
                <td>{item.id}</td>
                <td>{item.name}</td>
                <td>{item.email}</td>
                <td>
                  {item.status === 'Active'
                    ? <span className="text-success">Active</span>
                    : <span className="text-danger">Inactive</span>}
                </td>
                <td>
                  <button className="btn btn-sm btn-primary me-2" onClick={() => logEdit(item)}>Edit</button>
                  <button className="btn btn-sm btn-danger me-2" onClick={() => removeRecord(item.id)}>Delete</button>
                  <button className="btn btn-sm btn-warning" onClick={() => flipStatus(item.id)}>Toggle</button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="6" className="text-center">No matching records</td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Pagination */}
      <div className="d-flex justify-content-center mt-3">
        <nav>
          <ul className="pagination">
            {Array.from({ length: Math.ceil(filtered.length / rowsPerPage) }, (_, i) => (
              <li key={i} className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}>
                <button className="page-link" onClick={() => setCurrentPage(i + 1)}>
                  {i + 1}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}

export default DataTable;
