import type { School } from '../../types';
import { X, ExternalLink, MapPin, Phone, Mail, Globe } from 'lucide-react';

interface SchoolDetailProps {
  school: School;
  onClose: () => void;
  onAddToTracking: () => void;
  isAlreadyTracked: boolean;
}

export default function SchoolDetail({ school, onClose, onAddToTracking, isAlreadyTracked }: SchoolDetailProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white">
          <h2 className="text-xl font-bold">{school.name}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-500">Band</label>
              <p className="font-medium">{school.band || '-'}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">类型</label>
              <p className="font-medium">{school.type || '-'}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">教学语言</label>
              <p className="font-medium">{school.instructionMode || '-'}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">地区</label>
              <p className="font-medium">{school.district || '-'}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">性别</label>
              <p className="font-medium">{school.gender || '-'}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">学费</label>
              <p className="font-medium">{school.tuition || '免费'}</p>
            </div>
          </div>

          {school.address && (
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" />
              <div>
                <label className="text-sm text-gray-500">地址</label>
                <p className="font-medium">{school.address}</p>
              </div>
            </div>
          )}

          {school.phone && (
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <div>
                <label className="text-sm text-gray-500">电话</label>
                <p className="font-medium">{school.phone}</p>
              </div>
            </div>
          )}

          {school.email && (
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <div>
                <label className="text-sm text-gray-500">电邮</label>
                <a
                  href={`mailto:${school.email}`}
                  className="font-medium text-blue-600 hover:underline"
                >
                  {school.email}
                </a>
              </div>
            </div>
          )}

          {school.website && (
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <div>
                <label className="text-sm text-gray-500">网站</label>
                <a
                  href={school.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-blue-600 hover:underline flex items-center gap-1"
                >
                  {school.website}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t flex justify-end gap-3 sticky bottom-0 bg-white">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            关闭
          </button>
          <button
            onClick={onAddToTracking}
            disabled={isAlreadyTracked}
            className={`px-4 py-2 rounded-lg ${
              isAlreadyTracked
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isAlreadyTracked ? '已加入追踪' : '加入追踪'}
          </button>
        </div>
      </div>
    </div>
  );
}
