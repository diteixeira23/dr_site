// Aguarda o DOM carregar completamente antes de executar
document.addEventListener('DOMContentLoaded', function() {
  
  // SLIDER DE IMAGENS
  const slides = document.querySelector('.slides');
  
  // Verifica se o slider existe na página
  if (slides) {
    const totalSlides = document.querySelectorAll('.slides img').length;
    let slideIndex = 0;

    function showNextSlide() {
      slideIndex = (slideIndex + 1) % totalSlides;
      slides.style.transform = `translateX(-${slideIndex * (100 / totalSlides)}%)`;
    }

    // Muda de slide a cada 3 segundos
    setInterval(showNextSlide, 3000);
  }

  // ANIMAÇÃO DE SCROLL SUAVE PARA LINKS INTERNOS
  const links = document.querySelectorAll('a[href^="#"]');
  
  links.forEach(link => {
    link.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      
      if (href !== '#' && document.querySelector(href)) {
        e.preventDefault();
        const target = document.querySelector(href);
        target.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    });
  });

  // VALIDAÇÃO DO FORMULÁRIO DE MARCAÇÕES
  const formMarcacao = document.getElementById('formMarcacao');
  
  if (formMarcacao) {
    formMarcacao.addEventListener('submit', function(e) {
      e.preventDefault();
      
      // Recolher dados do formulário
      const nome = document.getElementById('nome').value;
      const telefone = document.getElementById('telefone').value;
      const servico = document.getElementById('servico').value;
      
      // Validação básica
      if (!nome || !telefone || !servico) {
        alert('Por favor, preencha todos os campos obrigatórios.');
        return;
      }
      
      // Aqui poderias adicionar código para enviar os dados para um servidor
      // Por exemplo, usando fetch() para enviar para um endpoint
      
      // Por agora, apenas mostra mensagem de sucesso
      alert('Obrigado pelo seu pedido de marcação, ' + nome + '! Entraremos em contacto em breve através do número ' + telefone + ' para confirmar.');
      
      // Limpa o formulário
      this.reset();
    });
  }

  // ANIMAÇÃO DE FADE-IN AO SCROLL
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver(function(entries) {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, observerOptions);

  // Aplica animação aos itens de serviço
  const servicoItems = document.querySelectorAll('.servico-item');
  servicoItems.forEach((item, index) => {
    item.style.opacity = '0';
    item.style.transform = 'translateY(20px)';
    item.style.transition = `all 0.5s ease ${index * 0.05}s`;
    observer.observe(item);
  });

  // Aplica animação às categorias
  const categorias = document.querySelectorAll('.categoria-servicos');
  categorias.forEach(categoria => {
    categoria.style.opacity = '0';
    categoria.style.transform = 'translateY(30px)';
    categoria.style.transition = 'all 0.6s ease';
    observer.observe(categoria);
  });

});