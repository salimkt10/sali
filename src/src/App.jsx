import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Package, Boxes, Truck, ShoppingCart,
  BarChart3, Settings, Search, Plus, Bell, Download,
  AlertTriangle, ArrowDownToLine, ArrowUpFromLine,
  Pencil, Trash2, X, Menu, Check, Activity
} from "lucide-react";

const initialProducts = [
  { id: 1, name: "Copper Pipe 15mm", sku: "CP-015", category: "Piping", warehouse: "Main Warehouse", quantity: 128, minStock: 40, cost: 18.5 },
  { id: 2, name: "Air Filter 20x20", sku: "AF-2020", category: "Filters", warehouse: "Main Warehouse", quantity: 18, minStock: 25, cost: 12 },
  { id: 3, name: "Digital Thermostat", sku: "TH-D100", category: "Controls", warehouse: "Deira Store", quantity: 64, minStock: 15, cost: 42 },
  { id: 4, name: "GI Duct Sheet 0.8mm", sku: "GI-080", category: "Ducting", warehouse: "Factory", quantity: 9, minStock: 20, cost: 75 },
  { id: 5, name: "PVC Drain Hose 2m", sku: "DH-002", category: "Accessories", warehouse: "Deira Store", quantity: 210, minStock: 50, cost: 3.2 },
  { id: 6, name: "Ball Valve 1 inch", sku: "BV-100", category: "Valves", warehouse: "Main Warehouse", quantity: 42, minStock: 20, cost: 16 }
];

const initialMovements = [
  { id: 1, product: "Copper Pipe 15mm", type: "Stock received", quantity: 40, date: new Date().toISOString() },
  { id: 2, product: "Air Filter 20x20", type: "Stock issued", quantity: 12, date: new Date().toISOString() }
];

function loadData(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

const currency = (value) =>
  new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED"
  }).format(value || 0);

export default function App() {
  const [products, setProducts] = useState(
    () => loadData("stockwise-products", initialProducts)
  );

  const [movements, setMovements] = useState(
    () => loadData("stockwise-movements", initialMovements)
  );

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [page, setPage] = useState("Overview");
  const [modal, setModal] = useState(null);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    localStorage.setItem("stockwise-products", JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem("stockwise-movements", JSON.stringify(movements));
  }, [movements]);

  const totalUnits = products.reduce(
    (sum, p) => sum + Number(p.quantity), 0
  );

  const totalValue = products.reduce(
    (sum, p) => sum + Number(p.quantity) * Number(p.cost), 0
  );

  const lowStock = products.filter(
    p => Number(p.quantity) <= Number(p.minStock)
  );

  const categories = [
    "All",
    ...new Set(products.map(p => p.category))
  ];

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        category === "All" || p.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  }

  function saveProduct(product) {
    if (editing) {
      setProducts(prev =>
        prev.map(p =>
          p.id === editing.id ? { ...product, id: editing.id } : p
        )
      );
      notify("Product updated successfully");
    } else {
      setProducts(prev => [
        { ...product, id: Date.now() },
        ...prev
      ]);
      notify("Product added successfully");
    }

    setModal(null);
    setEditing(null);
  }

  function deleteProduct(id) {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    setProducts(prev => prev.filter(p => p.id !== id));
    notify("Product deleted");
  }

  function recordMovement(productId, type, amount) {
    const product = products.find(p => p.id === Number(productId));
    const quantity = Number(amount);

    if (!product || !Number.isInteger(quantity) || quantity <= 0) {
      notify("Enter a valid quantity");
      return;
    }

    if (type === "Stock issued" && quantity > product.quantity) {
      notify("Insufficient stock available");
      return;
    }

    setProducts(prev =>
      prev.map(p =>
        p.id === product.id
          ? {
              ...p,
              quantity: p.quantity +
                (type === "Stock received" ? quantity : -quantity)
            }
          : p
      )
    );

    setMovements(prev => [
      {
        id: Date.now(),
        product: product.name,
        type,
        quantity,
        date: new Date().toISOString()
      },
      ...prev
    ].slice(0, 100));

    setModal(null);
    notify("Stock movement recorded");
  }

  function exportCSV() {
    const rows = [
      ["Product", "SKU", "Category", "Warehouse", "Quantity", "Minimum Stock", "Unit Cost"],
      ...products.map(p => [
        p.name, p.sku, p.category, p.warehouse,
        p.quantity, p.minStock, p.cost
      ])
    ];

    const csv = rows
      .map(row => row.map(value =>
        `"${String(value).replaceAll('"', '""')}"`
      ).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "stockwise-inventory.csv";
    link.click();
    URL.revokeObjectURL(url);

    notify("Inventory exported successfully");
  }

  const navigation = [
    { label: "WORKSPACE", items: [
      ["Overview", LayoutDashboard],
      ["Products", Package],
      ["Stock movements", Activity]
    ]},
    { label: "MANAGEMENT", items: [
      ["Purchases", ArrowDownToLine],
      ["Sales", ShoppingCart],
      ["Suppliers", Truck]
    ]},
    { label: "SYSTEM", items: [
      ["Reports", BarChart3],
      ["Settings", Settings]
    ]}
  ];

  return (
    <div className="app">

      <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><Boxes size={22}/></div>
          <div>
            <h2>stockwise</h2>
            <small>INVENTORY OS</small>
          </div>
          <button className="close-menu" onClick={() => setMobileMenu(false)}>
            <X size={19}/>
          </button>
        </div>

        <div className="workspace">
          <div className="workspace-avatar">A</div>
          <div>
            <b>My Business</b>
            <small>Free workspace</small>
          </div>
        </div>

        {navigation.map(group => (
          <div className="nav-group" key={group.label}>
            <p>{group.label}</p>
            {group.items.map(([name, Icon]) => (
              <button
                key={name}
                className={`nav-link ${page === name ? "active" : ""}`}
                onClick={() => {
                  setPage(name);
                  setMobileMenu(false);
                }}
              >
                <Icon size={17}/>
                {name}
                {name === "Products" && (
                  <span className="nav-number">{products.length}</span>
                )}
              </button>
            ))}
          </div>
        ))}

        <div className="sidebar-footer">
          <div className="profile">
            <div className="profile-avatar">AD</div>
            <div><b>Administrator</b><small>Store manager</small></div>
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <div className="scrim" onClick={() => setMobileMenu(false)}/>
      )}

      <main className="main">

        <header className="topbar">
          <div className="breadcrumb">
            <button className="menu-button" onClick={() => setMobileMenu(true)}>
              <Menu size={20}/>
            </button>
            Workspace <span>/</span> <b>{page}</b>
          </div>

          <div className="top-actions">
            <span className="system-status">● All systems operational</span>
            <button className="notification" onClick={() =>
              notify(`${lowStock.length} products need attention`)
            }>
              <Bell size={19}/>
              {lowStock.length > 0 && <i/>}
            </button>
            <div className="user-avatar">AD</div>
          </div>
        </header>

        <div className="content">

          <section className="page-heading">
            <div>
              <span className="eyebrow">INVENTORY MANAGEMENT</span>
              <h1>{page === "Overview" ? "Good morning, Admin" : page}</h1>
              <p>Here's what's happening with your inventory today.</p>
            </div>

            <div className="heading-buttons">
              <button className="btn secondary" onClick={exportCSV}>
                <Download size={16}/> Export CSV
              </button>
              <button className="btn primary" onClick={() => {
                setEditing(null);
                setModal("product");
              }}>
                <Plus size={17}/> Add product
              </button>
            </div>
          </section>

          {(page === "Overview" || page === "Reports") && (
            <>
              <section className="stats">
                <Stat icon={Package} label="Total products" value={products.length} color="blue"/>
                <Stat icon={Boxes} label="Total units" value={totalUnits.toLocaleString()} color="purple"/>
                <Stat icon={BarChart3} label="Inventory value" value={currency(totalValue)} color="green"/>
                <Stat icon={AlertTriangle} label="Low stock alerts" value={lowStock.length} color="orange"/>
              </section>

              <div className="dashboard-grid">

                <section className="panel">
                  <div className="panel-heading">
                    <div><h3>Inventory overview</h3><p>Your product catalogue</p></div>
                    <button className="link-button" onClick={() => setPage("Products")}>
                      View all →
                    </button>
                  </div>

                  <ProductFilters
                    search={search}
                    setSearch={setSearch}
                    category={category}
                    setCategory={setCategory}
                    categories={categories}
                  />

                  <ProductTable
                    products={filteredProducts.slice(0, 5)}
                    onEdit={p => { setEditing(p); setModal("product"); }}
                    onDelete={deleteProduct}
                  />
                </section>

                <section className="panel">
                  <div className="panel-heading">
                    <div><h3>Low stock alerts</h3><p>Products needing replenishment</p></div>
                    <span className="alert-badge">{lowStock.length} alerts</span>
                  </div>

                  {lowStock.length ? (
                    <div className="alerts">
                      {lowStock.map(p => (
                        <div className="alert-row" key={p.id}>
                          <div className="alert-icon"><Package size={17}/></div>
                          <div className="alert-info">
                            <b>{p.name}</b>
                            <small>{p.sku} · Minimum {p.minStock}</small>
                          </div>
                          <strong>{p.quantity}</strong>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty">
                      <Check size={25}/>
                      <b>All stock levels healthy</b>
                      <small>No low-stock products.</small>
                    </div>
                  )}

                  <button className="reorder-button" onClick={() => setModal("movement")}>
                    <Plus size={15}/> Record stock received
                  </button>
                </section>
              </div>

              <section className="panel movements-panel">
                <div className="panel-heading">
                  <div><h3>Recent stock movements</h3><p>Latest inventory transactions</p></div>
                  <button className="link-button" onClick={() => setPage("Stock movements")}>
                    View activity →
                  </button>
                </div>
                <MovementTable movements={movements.slice(0, 5)}/>
              </section>
            </>
          )}

          {page === "Products" && (
            <section className="panel">
              <ProductFilters
                search={search}
                setSearch={setSearch}
                category={category}
                setCategory={setCategory}
                categories={categories}
              />
              <ProductTable
                products={filteredProducts}
                onEdit={p => { setEditing(p); setModal("product"); }}
                onDelete={deleteProduct}
              />
            </section>
          )}

          {page === "Stock movements" && (
            <section className="panel">
              <div className="panel-heading">
                <div><h3>Stock activity</h3><p>Inventory transaction history</p></div>
                <button className="btn primary" onClick={() => setModal("movement")}>
                  <Plus size={16}/> New movement
                </button>
              </div>
              <MovementTable movements={movements}/>
            </section>
          )}

          {!["Overview", "Products", "Stock movements", "Reports"].includes(page) && (
            <section className="panel coming-soon">
              <Boxes size={35}/>
              <h2>{page} module</h2>
              <p>This module is planned for a future StockWise release.</p>
              <button className="btn secondary" onClick={() => setPage("Overview")}>
                Back to overview
              </button>
            </section>
          )}

          <footer>
            <span>© 2026 StockWise. Open-source inventory management.</span>
            <span>● Data saved in this browser</span>
          </footer>

        </div>
      </main>

      {modal === "product" && (
        <ProductModal
          product={editing}
          onClose={() => {setModal(null);setEditing(null);}}
          onSave={saveProduct}
        />
      )}

      {modal === "movement" && (
        <MovementModal
          products={products}
          onClose={() => setModal(null)}
          onSave={recordMovement}
        />
      )}

      {toast && <div className="toast"><Check size={17}/>{toast}</div>}
    </div>
  );
}

function Stat({icon:Icon,label,value,color}) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}><Icon size={20}/></div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>Current inventory data</small>
    </div>
  );
}

function ProductFilters({search,setSearch,category,setCategory,categories}) {
  return (
    <div className="filters">
      <div className="search-box">
        <Search size={16}/>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search product or SKU..."
        />
      </div>
      <select value={category} onChange={e => setCategory(e.target.value)}>
        {categories.map(c => <option key={c}>{c}</option>)}
      </select>
    </div>
  );
}

function ProductTable({products,onEdit,onDelete}) {
  if (!products.length) {
    return <div className="empty-table">No products found.</div>;
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>PRODUCT</th>
            <th>CATEGORY</th>
            <th>QUANTITY</th>
            <th>UNIT COST</th>
            <th>STATUS</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {products.map(p => (
            <tr key={p.id}>
              <td>
                <div className="product-name">
                  <div className="product-icon"><Package size={17}/></div>
                  <div><b>{p.name}</b><small>{p.sku}</small></div>
                </div>
              </td>
              <td>{p.category}</td>
              <td><b>{p.quantity}</b> units</td>
              <td>{currency(p.cost)}</td>
              <td>
                <span className={`status ${p.quantity <= p.minStock ? "low" : "healthy"}`}>
                  {p.quantity <= p.minStock ? "Low stock" : "In stock"}
                </span>
              </td>
              <td>
                <div className="row-actions">
                  <button title="Edit" onClick={() => onEdit(p)}><Pencil size={15}/></button>
                  <button title="Delete" onClick={() => onDelete(p.id)}><Trash2 size={15}/></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MovementTable({movements}) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr><th>PRODUCT</th><th>ACTIVITY</th><th>QUANTITY</th><th>DATE</th></tr>
        </thead>
        <tbody>
          {movements.map(m => (
            <tr key={m.id}>
              <td><b>{m.product}</b></td>
              <td>
                <span className={`movement ${m.type === "Stock received" ? "received" : "issued"}`}>
                  {m.type === "Stock received" ? <ArrowDownToLine size={13}/> : <ArrowUpFromLine size={13}/>}
                  {m.type}
                </span>
              </td>
              <td><b>{m.type === "Stock received" ? "+" : "−"}{m.quantity}</b></td>
              <td>{new Date(m.date).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!movements.length && <div className="empty-table">No movements recorded.</div>}
    </div>
  );
}

function Field({label,children}) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function ProductModal({product,onClose,onSave}) {
  const [form,setForm] = useState(product || {
    name:"",sku:"",category:"General",warehouse:"Main Warehouse",
    quantity:0,minStock:5,cost:0
  });

  const update = (key,value) =>
    setForm(prev => ({...prev,[key]:value}));

  function submit(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) {
      alert("Product name and SKU are required.");
      return;
    }

    onSave({
      ...form,
      quantity:Number(form.quantity),
      minStock:Number(form.minStock),
      cost:Number(form.cost)
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={e => {
      if (e.target === e.currentTarget) onClose();
    }}>
      <form className="modal" onSubmit={submit}>
        <div className="modal-heading">
          <div>
            <span className="eyebrow">PRODUCT CATALOGUE</span>
            <h2>{product ? "Edit product" : "Add new product"}</h2>
          </div>
          <button type="button" className="close-button" onClick={onClose}><X/></button>
        </div>

        <div className="form-grid">
          <Field label="Product name">
            <input required value={form.name} onChange={e=>update("name",e.target.value)} placeholder="Product name"/>
          </Field>
          <Field label="SKU / Product code">
            <input required value={form.sku} onChange={e=>update("sku",e.target.value)} placeholder="SKU-001"/>
          </Field>
          <Field label="Category">
            <input value={form.category} onChange={e=>update("category",e.target.value)}/>
          </Field>
          <Field label="Warehouse">
            <select value={form.warehouse} onChange={e=>update("warehouse",e.target.value)}>
              <option>Main Warehouse</option>
              <option>Deira Store</option>
              <option>Factory</option>
              <option>Showroom</option>
            </select>
          </Field>
          <Field label="Quantity">
            <input type="number" min="0" required value={form.quantity} onChange={e=>update("quantity",e.target.value)}/>
          </Field>
          <Field label="Minimum stock">
            <input type="number" min="0" required value={form.minStock} onChange={e=>update("minStock",e.target.value)}/>
          </Field>
          <Field label="Unit cost (AED)">
            <input type="number" min="0" step="0.01" value={form.cost} onChange={e=>update("cost",e.target.value)}/>
          </Field>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary"><Check size={16}/> Save product</button>
        </div>
      </form>
    </div>
  );
}

function MovementModal({products,onClose,onSave}) {
  const [productId,setProductId] = useState(products[0]?.id || "");
  const [type,setType] = useState("Stock received");
  const [quantity,setQuantity] = useState(1);

  return (
    <div className="modal-backdrop" onMouseDown={e => {
      if (e.target === e.currentTarget) onClose();
    }}>
      <form className="modal compact-modal" onSubmit={e => {
        e.preventDefault();
        onSave(productId,type,quantity);
      }}>
        <div className="modal-heading">
          <div><span className="eyebrow">INVENTORY</span><h2>Stock movement</h2></div>
          <button type="button" className="close-button" onClick={onClose}><X/></button>
        </div>

        {products.length ? <>
          <Field label="Select product">
            <select value={productId} onChange={e=>setProductId(e.target.value)}>
              {products.map(p=><option key={p.id} value={p.id}>{p.name} ({p.quantity} available)</option>)}
            </select>
          </Field>
          <Field label="Movement type">
            <select value={type} onChange={e=>setType(e.target.value)}>
              <option>Stock received</option>
              <option>Stock issued</option>
            </select>
          </Field>
          <Field label="Quantity">
            <input type="number" min="1" step="1" required value={quantity} onChange={e=>setQuantity(e.target.value)}/>
          </Field>
          <div className="modal-actions">
            <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn primary"><Check size={16}/> Save movement</button>
          </div>
        </> : <p>Add a product before recording stock movements.</p>}
      </form>
    </div>
  );
}
