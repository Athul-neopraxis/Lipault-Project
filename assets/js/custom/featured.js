import PageManager from "../theme/page-manager";

export default class ProductConfigurator extends PageManager {
  constructor(context) {
    super(context);
    console.log("context", context);
    this.accesstoken = context.credential;
  }

  onReady() {
    this.getVariants();
  }

  getVariants() {
    console.log("Access token:", this.accesstoken);

    fetch("/graphql", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.accesstoken}`,
      },
      body: JSON.stringify({
        query: `
            query {
                site {
                    featuredProducts {
                        edges {
                            node {
                                name
                                options {
                                    edges {
                                        node {
                                            displayName
                                            values {
                                                edges {
                                                    node {
                                                        label
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                                variants {
                                    edges {
                                        node {
                                            defaultImage {
                                                urlOriginal
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            `,
      }),
    })
    .then((response) => response.json())
  .then((data) => {
    const variants = data.data.site.featuredProducts.edges.map((edge) => ({
      name: edge.node.name,
      colors: edge.node.options.edges
        .filter((optionEdge) => optionEdge.node.displayName === "Color")
        .flatMap((optionEdge) =>
          optionEdge.node.values.edges.map((valueEdge) => valueEdge.node.label)
        ),
      images: edge.node.variants.edges.map((variantEdge) => ({
        color: variantEdge.node.defaultImage?.urlOriginal,
      })),
      
    }));

    console.log("Color Variants:", variants);

    variants.forEach((variant) => {
      const cardBody = document.querySelector(
        `.card-body[data-product-name="${variant.name}"]`
      );
      if (cardBody) {
        const colorContainer = cardBody.querySelector('.color-swatches-container');
        if (colorContainer) {
          colorContainer.innerHTML = ''; // Clear placeholder swatches

          variant.colors.forEach((color, index) => {
            const swatch = document.createElement('span');
            swatch.classList.add('color-swatch');
            swatch.style.backgroundColor = color.toLowerCase();
            swatch.title = color;
            swatch.setAttribute('data-color-name', color);
            swatch.setAttribute('data-index', index); // Index for mapping images
            colorContainer.appendChild(swatch);
          });
        }
        console.log("variantImage>>>>", variant.images);
        console.log("variantProductName>>>>", variant.name);
        
        
        const featuredCardContainer = cardBody.closest('.featured-card-container');
        const imageContainer = featuredCardContainer.querySelector('.image-container');
        
        if (imageContainer) {
          let imageElement = imageContainer.querySelector('.product-image');
          if (!imageElement) {
      
            // imageElement = document.createElement('img');
            // imageElement.classList.add('product-image', 'featured-card-image');
            // imageElement.src = variant.images[0]?.color; // Default image
            // imageElement.alt = `${variant.name} image`;
            // imageContainer.appendChild(imageElement);
          }
        }
      }
    });
    const swatches = document.querySelectorAll('.color-swatch');
swatches.forEach((swatch) => {
  swatch.addEventListener('click', function () {
    const productName = this.closest('.card-body').getAttribute('data-product-name');
    const colorName = this.getAttribute('data-color-name');

    // Find the correct product variant by product name
    const variant = variants.find((v) => v.name === productName);

    if (variant) {
      // Find the correct image by color name
      const correspondingImage = variant.images.find(
        (image) => image.color === colorName.toLowerCase()
      )?.color;

      console.log("Corresponding Image URL:", correspondingImage);

      const cardBody = this.closest('.card-body');
      const featuredCardContainer = cardBody.closest('.featured-card-container');
      const imageContainer = featuredCardContainer.querySelector('.image-container');

      if (imageContainer && correspondingImage) {
        const imageElement = imageContainer.querySelector('.card-img-container img');

        if (imageElement) {
          imageElement.src = correspondingImage;
        }
      }
    }
  });
});

  })
  .catch((error) => {
    console.error("Error fetching variants:", error);
  });
  }
}
