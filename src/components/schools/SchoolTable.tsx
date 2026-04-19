import type { School } from '../../types';
import { getBandColor } from '../../lib/utils';

interface SchoolTableProps {
  schools: School[];
  onSelect: (school: School) => void;
  loading: boolean;
}

export default function SchoolTable({ schools, onSelect, loading }: SchoolTableProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="h-96 bg-gray-100 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">学校名称</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Band</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">类型</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">教学语言</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">地区</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">性别</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {schools.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                  没有找到符合条件的学校
                </td>
              </tr>
            ) : (
              schools.map((school) => (
                <tr
                  key={school.id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => onSelect(school)}
                >
                  <td className="px-4 py-3 font-medium">{school.name}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getBandColor(school.band)}`}>
                      {school.band}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{school.type}</td>
                  <td className="px-4 py-3 text-gray-600">{school.instructionMode}</td>
                  <td className="px-4 py-3 text-gray-600">{school.district}</td>
                  <td className="px-4 py-3 text-gray-600">{school.gender}</td>
                  <td className="px-4 py-3">
                    <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                      查看详情
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
