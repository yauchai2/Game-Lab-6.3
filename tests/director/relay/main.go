package main

import (
	"bufio"
	"fmt"
	"github.com/pion/logging"
	"github.com/pion/turn/v4"
	"net"
	"os"
	"sync/atomic"
	"time"
)

// This local relay is accessible over this computer's loopback interface only.
// Messages are never logged. Print counts for the driver, never credentials.
type link struct {
	net.PacketConn
	drop     atomic.Bool
	tx       atomic.Int64
	lost     atomic.Int64
	eligible atomic.Int64
	pending  atomic.Int64
	total    atomic.Int64
	impaired bool
}

func (f *link) WriteTo(pkt []byte, addr net.Addr) (int, error) {
	peer, ok := addr.(*net.UDPAddr)
	if !ok || !peer.IP.Equal(net.IPv4(127, 0, 0, 1)) {
		panic("test network not isolated")
	}
	n := f.tx.Add(1)
	if n == 5 {
		f.stats()
	}
	f.total.Add(int64(len(pkt)))
	if f.drop.Load() {
		f.lost.Add(1)
		return len(pkt), nil
	}
	if f.impaired {
		if len(pkt) > 128 && f.eligible.Add(1)%223 == 0 {
			f.lost.Add(1)
			return len(pkt), nil
		}
		// WriteTo must not block the Pion receive loop. Copy datagrams since
		// the caller is free to reuse its buffer as soon as WriteTo returns.
		data := append([]byte(nil), pkt...)
		f.pending.Add(1)
		time.AfterFunc(time.Duration(16+n%4)*time.Millisecond, func() {
			defer f.pending.Add(-1)
			_, _ = f.PacketConn.WriteTo(data, addr)
		})
		return len(pkt), nil
	}
	return f.PacketConn.WriteTo(pkt, addr)
}
func (f *link) stats() {
	fmt.Println("COUNT", f.tx.Load(), f.lost.Load(), f.total.Load(), f.eligible.Load(), f.pending.Load())
}
func main() {
	input := bufio.NewScanner(os.Stdin)
	if !input.Scan() {
		return
	}
	user := input.Text()
	if !input.Scan() {
		return
	}
	secret := input.Text()
	if len(secret) < 20 || len(user) < 8 {
		return
	}
	host := net.IPv4(127, 0, 0, 1)
	sock, err := net.ListenPacket("udp4", "127.0.0.1:0")
	if err != nil {
		return
	}
	wire := &link{PacketConn: sock, impaired: len(os.Args) == 2 && os.Args[1] == "delay"}
	realm := "localhost"
	log := logging.NewDefaultLoggerFactory()
	log.DefaultLogLevel = logging.LogLevelDisabled
	relay, err := turn.NewServer(turn.ServerConfig{
		Realm: realm, LoggerFactory: log,
		AuthHandler: func(u, r string, src net.Addr) ([]byte, bool) {
			udp, ok := src.(*net.UDPAddr)
			if !ok || !udp.IP.Equal(host) || u != user || r != realm {
				return nil, false
			}
			return turn.GenerateAuthKey(u, r, secret), true
		},
		PacketConnConfigs: []turn.PacketConnConfig{{PacketConn: wire,
			PermissionHandler:     func(src net.Addr, peer net.IP) bool { return peer.Equal(host) },
			RelayAddressGenerator: &turn.RelayAddressGeneratorStatic{RelayAddress: host, Address: "127.0.0.1"},
		}},
	})
	if err != nil {
		sock.Close()
		return
	}
	defer relay.Close()
	fmt.Println("READY", wire.LocalAddr().(*net.UDPAddr).Port)
	tick := time.NewTicker(200 * time.Millisecond)
	defer tick.Stop()
	go func() {
		for range tick.C {
			wire.stats()
		}
	}()
	for input.Scan() {
		switch input.Text() {
		case "cut":
			wire.drop.Store(true)
		case "on":
			wire.drop.Store(false)
		case "end":
			return
		}
		wire.stats()
		fmt.Println("ACK")
	}
}
