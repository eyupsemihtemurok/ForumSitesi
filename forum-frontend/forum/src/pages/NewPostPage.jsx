import React, { useState, useRef } from "react";
import ReactQuill from "react-quill";
import { useNavigate } from "react-router-dom";
import "react-quill/dist/quill.snow.css";
import "./NewPostPage.css";

const categories = [
  { id: 1, name: "Genel" },
  { id: 2, name: "Yazılım" },
  { id: 3, name: "Oyun" },
  { id: 4, name: "Konu Dışı" },
];

export default function NewPostPage() {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [files, setFiles] = useState([]);
  const [spoiler, setSpoiler] = useState(false);
  const navigate = useNavigate();

  const fileInputRef = useRef();

  // Etiket ekle
  const handleTagInput = (e) => {
    if (
      (e.key === "Enter" || e.key === ",") &&
      tagInput.trim() &&
      !tags.includes(tagInput.trim())
    ) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
      e.preventDefault();
    }
  };

  const removeTag = (tag) => setTags(tags.filter((t) => t !== tag));

  // Dosya ekle
  const handleFileChange = (e) => {
    const newFiles = Array.from(e.target.files);
    setFiles([...files, ...newFiles]);
    e.target.value = "";
  };

  // Dosya sil
  const removeFile = (name) => setFiles(files.filter(f => f.name !== name));

  // Sürükle-bırak dosya
  const handleDrop = (e) => {
    e.preventDefault();
    const dropped = Array.from(e.dataTransfer.files);
    setFiles([...files, ...dropped]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !category || !content) {
      alert("Başlık, kategori ve içerik zorunlu!");
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("content", content);
    formData.append("category_id", category);
    formData.append("is_pinned", 0);
    formData.append("is_locked", 0);

    files.forEach(file => {
      formData.append("files", file);
    });

    formData.append("tags", JSON.stringify(tags));
    formData.append("spoiler", spoiler);

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + localStorage.getItem("token")
        },
        body: formData
      });

      const result = await res.json();
      if (res.ok) {
        alert("Konu başarıyla eklendi.");
        navigate(`/posts/${result.postId}`);
      } else {
        alert(result.message || "Hata oluştu!");
      }
    } catch (err) {
      alert("Sunucu hatası!");
    }
  };

  function getCategoryIdByName(name) {
    const cat = categories.find(c => c.name === name);
    return cat ? cat.id : "";
  }

  return (
    <div className="new-post-page">
      <div className="new-post-title">Yeni Konu Aç</div>
      <form className="new-post-form" onSubmit={handleSubmit} autoComplete="off">
        {/* Başlık */}
        <div className="new-form-group">
          <label htmlFor="title">Başlık <span className="req">*</span></label>
          <input
            id="title"
            type="text"
            placeholder="Konu başlığını yazın"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
            autoFocus
          />
        </div>

        {/* Kategori */}
        <div className="new-form-group">
          <label htmlFor="category">Kategori <span className="req">*</span></label>
          <select
            id="category"
            value={category}
            onChange={e => setCategory(e.target.value)}
            required
          >
            <option value="">Seçiniz</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>

        {/* Etiketler */}
        <div className="new-form-group">
          <label>Etiketler</label>
          <div className="tag-input-box">
            {tags.map(tag => (
              <span className="tag" key={tag}>
                {tag}
                <button type="button" onClick={() => removeTag(tag)}>×</button>
              </span>
            ))}
            <input
              type="text"
              placeholder="Etiket ekle..."
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={handleTagInput}
              className="tag-input"
            />
          </div>
        </div>

        {/* Dosya */}
        <div
          className="new-form-group file-drop-area"
          onDragOver={e => e.preventDefault()}
          onDrop={handleDrop}
        >
          <label>Dosya ekle</label>
          <input
            type="file"
            multiple
            ref={fileInputRef}
            style={{ display: "none" }}
            onChange={handleFileChange}
          />
          <button type="button" className="file-btn" onClick={() => fileInputRef.current.click()}>
            Dosya Seç / Sürükle-bırak
          </button>
          <div className="file-list">
            {files.map((file, i) => (
              <div className="file-chip" key={file.name + i}>
                {file.name}
                <button type="button" onClick={() => removeFile(file.name)}>×</button>
              </div>
            ))}
          </div>
        </div>

        {/* Spoiler */}
        <div className="new-form-group">
          <label>
            <input
              type="checkbox"
              checked={spoiler}
              onChange={e => setSpoiler(e.target.checked)}
              style={{ marginRight: 7 }}
            />
            Spoiler içeriği var
          </label>
        </div>

        {/* İçerik */}
        <div className="new-form-group">
          <label>İçerik <span className="req">*</span></label>
          <ReactQuill
            value={content}
            onChange={setContent}
            theme="snow"
            placeholder="Konu içeriğini yazın..."
            modules={{
              toolbar: [
                [{ 'header': [1, 2, false] }],
                ['bold', 'italic', 'underline', 'strike'],
                [{ 'list': 'ordered' }, { 'list': 'bullet' }],
                ['link', 'image'],
                ['clean']
              ]
            }}
          />
        </div>

        {/* Gönder butonu */}
        <button className="new-post-btn" type="submit">
          Konuyu Paylaş
        </button>
      </form>
    </div>
  );
}