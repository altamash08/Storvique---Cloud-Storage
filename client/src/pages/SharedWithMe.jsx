import { useEffect, useState } from 'react'
import {Link, useParams} from 'react-router-dom'
import api from '../config/api'
import { Spinner } from '../components/ui/Spinner'
import { DownloadIcon, LockIcon, LucideFolder } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { formatBytes, getFileIcon } from '../assets/assets'

const SharedWithMe = () => {

  const {token} = useParams()
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)

  useEffect(()=>{
    setIsLoading(true)
    api.get(`/api/shares/access/${token}`).then((res)=>{
      setData(res.data)
    }).catch((err)=>{
      setError(err.response?.data?.error || "Unable to load shared item.");
    }).finally(()=> setIsLoading(false))
  },[token])


  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Minimal Header */}
      <header className='h-[60px] border-b-4 border-black bg-white px-6 flex items-center justify-between'>
        <Link to="/" className="flex items-center gap-3">
          <img src="/logo.svg" alt="logo" className="size-8"/>
          <span className='text-2xl font-bold uppercase tracking-widest'>Storvique</span>
        </Link>
        <Link to="/login" className="text-xs font-bold uppercase tracking-wide bg-black text-white px-4 py-2 border-2 border-black hover:bg-gray-800 transition-colors">
          Sign In
        </Link>
      </header>

       {/* Content Container */}
       <main className="flex-1 flex items-center justify-center p-6">
          {isLoading ? (
            <div className="text-center space-y-4 border-2 border-black p-8 bg-white">
              <Spinner size='lg' className="text-[var(--brutalist-accent)]"/>
              <p className="text-sm font-bold uppercase tracking-wide">Loading shared item...</p>
            </div>
          ) : error ? (
            <div className='max-w-md w-full p-8 border-4 border-black bg-white text-center space-y-6'>
              <div className="bg-black text-white p-3 border-2 border-black inline-flex">
                <LockIcon className="size-7"/>
              </div>
              <div>
                <h3 className="text-2xl font-bold uppercase tracking-widest mb-2">Link Unavailable</h3>
                <p className="text-sm font-bold uppercase tracking-wide text-gray-600">{error}</p>
              </div>
              <div className='pt-4'>
                <Link to="/">
                  <Button variant='secondary'>Go to Homepage</Button>
                </Link>
              </div>
            </div>
          ) : data?.resource_type === "file" ? (
            <div className="max-w-xl w-full border-4 border-black bg-white text-center space-y-8 animate-fade-in">
              <div className="bg-gray-100 border-2 border-black p-5 inline-block">
                {getFileIcon(data.file.mime_type, "size-12")}
              </div>

              <div>
                <h2 className="text-2xl font-bold uppercase tracking-widest mb-3">{data.file.name}</h2>
                <p className="text-sm font-bold uppercase tracking-wide text-gray-600">
                  Size: {formatBytes(data.file.size)} • Shared by {data.owner?.name || "User"}
                </p>
              </div>

              {data.permission === "download" ? (
                <div className="border-2 border-black bg-gray-100 p-4 text-xs font-bold uppercase tracking-wide text-gray-800">
                  This link grants <span className="text-[var(--brutalist-accent)]">download-only</span> permission.
                </div>
              ) : null}

              {data.url && (
                <a href={data.url} download={data.file.name} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 w-full py-4 bg-[var(--brutalist-accent)] hover:bg-orange-700 text-black font-bold uppercase tracking-wide text-sm border-2 border-black transition-colors">
                  <DownloadIcon className="size-4"/> <span>Download File</span>
                </a>
              )}
            </div>
          ) : (
            // Folder view
            <div className='max-w-2xl w-full border-4 border-black bg-white space-y-6 p-8'>
              <div className="flex items-center gap-4 border-b-4 border-black pb-4">
                  <div className="bg-gray-100 border-2 border-black p-3 inline-block">
                    <LucideFolder className="size-7 fill-[var(--brutalist-accent)]"/>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold uppercase tracking-widest">{data.folder.name}</h2>
                    <p className="text-sm font-bold uppercase tracking-wide text-gray-600">Shared Folder by {data.owner?.name || "User"}</p>
                  </div>
              </div>

              <div className='space-y-4'>
                <h2 className="text-xs font-bold uppercase tracking-widest border-l-4 border-black pl-3">Contents</h2>

                {!data.files || data.files.length === 0 ? (
                  <div className="border-2 border-black bg-white p-8 text-center text-sm font-bold uppercase tracking-wide text-gray-600">
                    This folder is empty.
                  </div>
                ): (
                  <div className="divide-y divide-black bg-gray-50 border-2 border-black overflow-hidden">
                    {data.files.map((f)=>(
                      <div key={f.id} className='p-4 flex items-center justify-between hover:bg-black hover:text-white transition-colors group'>
                        <div className='flex items-center gap-4 min-w-0 pr-4'>
                          {getFileIcon(f.mime_type, "size-6 shrink-0")}
                           <div className="min-w-0">
                            <p className="text-sm font-bold uppercase tracking-wide truncate">{f.name}</p>
                            <p className="text-xs font-bold uppercase tracking-wide text-gray-600">{formatBytes(f.size)}</p>
                          </div>
                        </div>
                        {f.url && (
                          <a href={f.url} download={f.name} target="_blank" rel="noreferrer" className='inline-flex items-center justify-center gap-2 px-4 py-2 bg-[var(--brutalist-accent)] hover:bg-orange-700 text-black font-bold uppercase tracking-wide text-xs border-2 border-black transition-colors shrink-0'>
                             <DownloadIcon className="size-3.5" /> <span>Download</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
       </main>
    </div>
  )
}

export default SharedWithMe
