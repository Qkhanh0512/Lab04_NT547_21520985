// src/App.js
import { useState } from 'react';
import { ethers } from 'ethers';
import MyNFT_ABI from './utils/MyNFT.json';
import './App.css';

// ==================================================================
// !!! CẬP NHẬT 2 GIÁ TRỊ NÀY BẰNG THÔNG TIN MỚI NHẤT CỦA BẠN !!!
const contractAddress = "0x233D49dF9B4421D0E6Ac05D8cF8deD505744E600"; 
const metadataURI = "https://gateway.pinata.cloud/ipfs/bafkreibf7uiscfjfc6b67wcon73hg6quyaidiruqid2p54tytexcsrvv4q";
// ==================================================================

function App() {
  const [walletAddress, setWalletAddress] = useState(null);
  const [mintingStatus, setMintingStatus] = useState(null);
  const [txHash, setTxHash] = useState(null);
  
  // Các state cho Yêu cầu 3 & 4
  const [searchId, setSearchId] = useState('');
  const [nftData, setNftData] = useState(null);
  const [myNFTs, setMyNFTs] = useState([]);

  // Hàm phụ trợ: Chuyển "ipfs://" thành link HTTP chuẩn
  const resolveIPFS = (url) => {
    if (!url) return "";
    return url.startsWith("ipfs://") 
      ? url.replace("ipfs://", "https://gateway.pinata.cloud/ipfs/") 
      : url;
  };

  async function connectWallet() {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setWalletAddress(accounts[0]);
      } catch (error) {
        console.error('Lỗi kết nối ví', error);
      }
    } else {
      alert('Vui lòng cài đặt MetaMask!');
    }
  }

  // YÊU CẦU 1 & 2: Mint NFT kèm Phí
  async function handleMint() {
    if (!walletAddress) {
      alert("Vui lòng kết nối ví trước.");
      return;
    }
    
    if (typeof window.ethereum !== 'undefined') {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      const nftContract = new ethers.Contract(contractAddress, MyNFT_ABI, signer);

      try {
        setMintingStatus('Minting... Vui lòng xác nhận và trả phí 0.01 ETH trên MetaMask.');
        setTxHash(null);

        // Chuyển 0.01 ETH thành đơn vị wei để gửi cho Smart Contract
        const mintFee = ethers.utils.parseEther("0.01"); 
        const tx = await nftContract.safeMint(walletAddress, metadataURI, { value: mintFee });
        
        setMintingStatus('Đang chờ giao dịch được xác nhận...');
        await tx.wait();
        
        setMintingStatus('Mint thành công!');
        setTxHash(tx.hash);

      } catch (error) {
        console.error('Minting failed:', error);
        setMintingStatus(`Mint thất bại: ${error.message}`);
      }
    }
  }

  // YÊU CẦU 3: Tìm NFT theo ID
  async function fetchNFTById() {
    if (searchId === '') return;
    try {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const nftContract = new ethers.Contract(contractAddress, MyNFT_ABI, provider);
      
      const uri = await nftContract.tokenURI(searchId); 
      const response = await fetch(resolveIPFS(uri)); 
      const metadata = await response.json();
      setNftData(metadata);
    } catch (error) {
      alert("Không tìm thấy NFT ID này hoặc lỗi kết nối!");
      console.error(error);
    }
  }

  // YÊU CẦU 4: Tải toàn bộ bộ sưu tập
  async function fetchMyCollection() {
    if (!walletAddress) return;
    try {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const nftContract = new ethers.Contract(contractAddress, MyNFT_ABI, provider);
      
      const balance = await nftContract.balanceOf(walletAddress);
      let tempArray = [];
      
      for (let i = 0; i < balance; i++) {
        const tokenId = await nftContract.tokenOfOwnerByIndex(walletAddress, i);
        const uri = await nftContract.tokenURI(tokenId);
        const response = await fetch(resolveIPFS(uri));
        const metadata = await response.json();
        
        tempArray.push({ id: tokenId.toString(), ...metadata });
      }
      setMyNFTs(tempArray);
    } catch (error) {
      console.error("Lỗi khi tải bộ sưu tập:", error);
    }
  }

  return (
    <div className="App">
      <header className="App-header" style={{ paddingBottom: '50px' }}>
        <h1>My NFT DApp - UIT Lab 4</h1>
        
        <button onClick={connectWallet} className="connect-button">
          {walletAddress 
            ? `Connected: ${walletAddress.substring(0, 6)}...${walletAddress.substring(38)}` 
            : 'Connect Wallet'}
        </button>

        {walletAddress && (
          <div className="mint-container">
            <button onClick={handleMint} className="mint-button">Mint My NFT (Phí: 0.01 ETH)</button>
            {mintingStatus && <p className="status-text">{mintingStatus}</p>}
            {txHash && (
              <p className="tx-link">
                Xem giao dịch: 
                <a href={`https://sepolia.etherscan.io/tx/${txHash}`} target="_blank" rel="noopener noreferrer" style={{ marginLeft: '5px' }}>Etherscan</a>
              </p>
            )}
          </div>
        )}

        {/* --- GIAO DIỆN YÊU CẦU 3 --- */}
        {walletAddress && (
          <div style={{ marginTop: '40px', padding: '20px', border: '1px solid #61dafb', borderRadius: '10px', width: '80%', maxWidth: '500px' }}>
            <h3 style={{ marginTop: 0 }}>Tìm kiếm NFT theo ID</h3>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
              <input 
                type="number" 
                placeholder="Nhập Token ID (VD: 0)" 
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                style={{ padding: '10px', borderRadius: '5px', border: 'none', outline: 'none', width: '60%' }}
              />
              <button onClick={fetchNFTById} className="connect-button" style={{ marginTop: 0 }}>Tìm kiếm</button>
            </div>
            
            {nftData && (
              <div style={{ marginTop: '20px', textAlign: 'center' }}>
                <h4 style={{ color: '#61dafb' }}>{nftData.name}</h4>
                <p style={{ fontSize: '14px' }}>{nftData.description}</p>
                <img src={resolveIPFS(nftData.image)} alt="NFT" style={{ width: '200px', borderRadius: '10px', marginTop: '10px' }} />
              </div>
            )}
          </div>
        )}

        {/* --- GIAO DIỆN YÊU CẦU 4 --- */}
        {walletAddress && (
          <div style={{ marginTop: '40px', width: '90%', maxWidth: '800px', textAlign: 'center' }}>
            <h3 style={{ borderBottom: '1px solid #61dafb', paddingBottom: '10px', display: 'inline-block' }}>Bộ sưu tập của tôi</h3>
            <br />
            <button onClick={fetchMyCollection} className="connect-button" style={{ marginTop: '10px' }}>Tải danh sách NFT</button>
            
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '30px' }}>
              {myNFTs.length === 0 ? (
                <p style={{ fontSize: '14px', fontStyle: 'italic', color: '#aaa' }}>Chưa có dữ liệu, hãy nhấn Tải danh sách.</p>
              ) : (
                myNFTs.map((nft, index) => (
                  <div key={index} style={{ border: '1px solid #4CAF50', padding: '15px', borderRadius: '10px', width: '200px', backgroundColor: '#1e2127' }}>
                    <p style={{ margin: '0 0 10px 0', color: '#61dafb', fontWeight: 'bold' }}>ID: #{nft.id}</p>
                    <img src={resolveIPFS(nft.image)} alt="NFT" style={{ width: '100%', borderRadius: '5px', aspectRatio: '1/1', objectFit: 'cover' }} />
                    <p style={{ fontSize: '16px', fontWeight: 'bold', margin: '15px 0 5px 0' }}>{nft.name}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </header>
    </div>
  );
}

export default App;